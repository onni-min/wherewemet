import type { RepoContext } from './context';
import type { Db } from './db';
import { NotFoundError } from './errors';
import { buildSet, type EncounterRow, toEncounter } from './rows';
import { rebuildSearchText } from './searchText';
import type { Encounter, EncounterSource, EventEncounter, Id, PersonEncounter } from './types';

export type AddEncounterInput = {
  personId: Id;
  eventId?: Id | null;
  /** Defaults to now. */
  metAt?: number;
  lat?: number | null;
  lng?: number | null;
  accuracyM?: number | null;
  source: EncounterSource;
  note?: string | null;
};

export type EncounterPatch = Partial<
  Pick<Encounter, 'eventId' | 'metAt' | 'lat' | 'lng' | 'accuracyM' | 'note'>
>;

const ENCOUNTER_COLUMNS: { [K in keyof Required<EncounterPatch>]: string } = {
  eventId: 'event_id',
  metAt: 'met_at',
  lat: 'lat',
  lng: 'lng',
  accuracyM: 'accuracy_m',
  note: 'note',
};

export function createEncountersRepo(ctx: RepoContext) {
  const { db, newId, now, emit } = ctx;

  const getIn = async (q: Db, id: Id) => {
    const r = await q.get<EncounterRow>('SELECT * FROM encounters WHERE id = ?', [id]);
    return r ? toEncounter(r) : null;
  };

  async function update(id: Id, patch: EncounterPatch): Promise<Encounter> {
    const e = await db.tx(async (t) => {
      const before = await getIn(t, id);
      if (!before) throw new NotFoundError('encounter', id);
      const { sql, params } = buildSet(patch, ENCOUNTER_COLUMNS);
      if (sql)
        await t.run(`UPDATE encounters SET ${sql}, updated_at = ? WHERE id = ?`, [
          ...params,
          now(),
          id,
        ]);
      if (patch.note !== undefined || patch.eventId !== undefined)
        await rebuildSearchText(t, [before.personId]);
      return (await getIn(t, id))!;
    });
    emit('encounters', 'people');
    return e;
  }

  return {
    getEncounter: (id: Id) => getIn(db, id),

    /** Written before LinkedIn opens (SPEC §8 reliability). */
    async addEncounter(input: AddEncounterInput): Promise<Encounter> {
      const ts = now();
      const e = await db.tx(async (t) => {
        const id = newId();
        await t.run(
          `INSERT INTO encounters (id, person_id, event_id, met_at, lat, lng, accuracy_m, source, note,
             created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            input.personId,
            input.eventId ?? null,
            input.metAt ?? ts,
            input.lat ?? null,
            input.lng ?? null,
            input.accuracyM ?? null,
            input.source,
            input.note?.trim() || null,
            ts,
            ts,
          ],
        );
        await rebuildSearchText(t, [input.personId]);
        return (await getIn(t, id))!;
      });
      emit('encounters', 'people');
      return e;
    },

    /** Edits an encounter. Also used for the late location fill (SPEC §3.3-e). */
    updateEncounter: update,

    moveToEvent: (id: Id, eventId: Id | null) => update(id, { eventId }),

    async deleteEncounter(id: Id): Promise<void> {
      await db.tx(async (t) => {
        const e = await getIn(t, id);
        if (!e) return;
        await t.run('DELETE FROM encounters WHERE id = ?', [id]);
        await rebuildSearchText(t, [e.personId]);
      });
      emit('encounters', 'people');
    },

    /** An event's encounters with their people, in capture order (SPEC §3.6). */
    async listForEvent(eventId: Id): Promise<EventEncounter[]> {
      return mapEventEncounters(
        await db.all(
          `SELECT e.*, p.slug AS p_slug, p.display_name AS p_display_name, p.company AS p_company,
                  p.position AS p_position, p.connection_status AS p_connection_status
             FROM encounters e JOIN people p ON p.id = e.person_id
            WHERE e.event_id = ? ORDER BY e.met_at ASC, e.created_at ASC`,
          [eventId],
        ),
      );
    },

    /** Encounters without an event, newest first (the Events tab's Unfiled row). */
    async listUnfiled(): Promise<EventEncounter[]> {
      return mapEventEncounters(
        await db.all(
          `SELECT e.*, p.slug AS p_slug, p.display_name AS p_display_name, p.company AS p_company,
                  p.position AS p_position, p.connection_status AS p_connection_status
             FROM encounters e JOIN people p ON p.id = e.person_id
            WHERE e.event_id IS NULL ORDER BY e.met_at DESC`,
        ),
      );
    },

    /** A person's timeline, newest first. */
    async listForPerson(personId: Id): Promise<PersonEncounter[]> {
      const rows = await db.all<
        EncounterRow & { event_name: string | null; event_place_name: string | null }
      >(
        `SELECT e.*, ev.name AS event_name, ev.place_name AS event_place_name
           FROM encounters e LEFT JOIN events ev ON ev.id = e.event_id
          WHERE e.person_id = ? ORDER BY e.met_at DESC`,
        [personId],
      );
      return rows.map((r) => ({
        ...toEncounter(r),
        eventName: r.event_name,
        eventPlaceName: r.event_place_name,
      }));
    },

    /** The person's encounter in this event, if any (SPEC §3.3: no duplicate on a re-scan). */
    async findInEvent(personId: Id, eventId: Id): Promise<Encounter | null> {
      const r = await db.get<EncounterRow>(
        'SELECT * FROM encounters WHERE person_id = ? AND event_id = ? ORDER BY met_at ASC LIMIT 1',
        [personId, eventId],
      );
      return r ? toEncounter(r) : null;
    },
  };
}

type EventEncounterRow = EncounterRow & {
  p_slug: string | null;
  p_display_name: string;
  p_company: string | null;
  p_position: string | null;
  p_connection_status: string;
};

function mapEventEncounters(rows: unknown[]): EventEncounter[] {
  return (rows as EventEncounterRow[]).map((r) => ({
    ...toEncounter(r),
    person: {
      id: r.person_id,
      slug: r.p_slug,
      displayName: r.p_display_name,
      company: r.p_company,
      position: r.p_position,
      connectionStatus: r.p_connection_status as EventEncounter['person']['connectionStatus'],
    },
  }));
}

export type EncountersRepo = ReturnType<typeof createEncountersRepo>;
