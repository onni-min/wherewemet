import { computeAutoEnd, isExpired } from '@/core/events';

import type { RepoContext } from './context';
import type { Db } from './db';
import { ActiveEventExistsError, NotFoundError } from './errors';
import { buildSet, type EventRow, toEvent } from './rows';
import { personIdsForEvent, rebuildSearchText } from './searchText';
import type { SettingsRepo } from './settings.repo';
import type { Event, EventWithCount, Id } from './types';

export type StartEventInput = {
  name: string;
  placeName?: string | null;
  lat?: number | null;
  lng?: number | null;
  accuracyM?: number | null;
  /** Defaults to now. The UI allows up to 12 h in the past (SPEC §3.2). */
  startedAt?: number;
};

export type EventPatch = Partial<
  Pick<
    Event,
    | 'name'
    | 'placeName'
    | 'lat'
    | 'lng'
    | 'accuracyM'
    | 'startedAt'
    | 'endedAt'
    | 'autoEndAt'
    | 'notes'
  >
>;

const EVENT_COLUMNS: { [K in keyof Required<EventPatch>]: string } = {
  name: 'name',
  placeName: 'place_name',
  lat: 'lat',
  lng: 'lng',
  accuracyM: 'accuracy_m',
  startedAt: 'started_at',
  endedAt: 'ended_at',
  autoEndAt: 'auto_end_at',
  notes: 'notes',
};

export function createEventsRepo(ctx: RepoContext, settings: SettingsRepo) {
  const { db, newId, now, emit } = ctx;

  const getIn = async (q: Db, id: Id) => {
    const r = await q.get<EventRow>('SELECT * FROM events WHERE id = ?', [id]);
    return r ? toEvent(r) : null;
  };

  /** Ends an expired active event at its auto_end_at (SPEC §3.5). Returns the event it ended. */
  async function applyAutoEndIn(q: Db, at: number): Promise<Event | null> {
    const r = await q.get<EventRow>('SELECT * FROM events WHERE ended_at IS NULL');
    if (!r) return null;
    const e = toEvent(r);
    if (!isExpired(e, at)) return null;
    await q.run('UPDATE events SET ended_at = auto_end_at, updated_at = ? WHERE id = ?', [
      at,
      e.id,
    ]);
    return { ...e, endedAt: e.autoEndAt, updatedAt: at };
  }

  return {
    getEvent: (id: Id) => getIn(db, id),

    /** Applies auto-end if due. Call on launch, foreground and on a timer. */
    async applyAutoEnd(at: number = now()): Promise<Event | null> {
      const ended = await db.tx((t) => applyAutoEndIn(t, at));
      if (ended) emit('events');
      return ended;
    },

    /** The active event, after applying (and persisting) auto-end. */
    async getActiveEvent(at: number = now()): Promise<Event | null> {
      const { ended, active } = await db.tx(async (t) => {
        const ended = await applyAutoEndIn(t, at);
        const r = await t.get<EventRow>('SELECT * FROM events WHERE ended_at IS NULL');
        return { ended, active: r ? toEvent(r) : null };
      });
      if (ended) emit('events');
      return active;
    },

    /** Throws ActiveEventExistsError if another event is still active. */
    async startEvent(input: StartEventInput): Promise<Event> {
      const name = input.name.trim();
      if (name === '') throw new RangeError('Event name is required');
      const t0 = now();
      const startedAt = input.startedAt ?? t0;
      const hours = await settings.get('auto_end_hours');
      const event = await db.tx(async (t) => {
        await applyAutoEndIn(t, t0);
        const active = await t.get<EventRow>('SELECT * FROM events WHERE ended_at IS NULL');
        if (active) throw new ActiveEventExistsError(toEvent(active));
        const e: Event = {
          id: newId(),
          name,
          placeName: input.placeName?.trim() || null,
          lat: input.lat ?? null,
          lng: input.lng ?? null,
          accuracyM: input.accuracyM ?? null,
          startedAt,
          endedAt: null,
          autoEndAt: computeAutoEnd(startedAt, hours),
          notes: null,
          createdAt: t0,
          updatedAt: t0,
        };
        await t.run(
          `INSERT INTO events (id, name, place_name, lat, lng, accuracy_m, started_at, ended_at,
             auto_end_at, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
          [e.id, e.name, e.placeName, e.lat, e.lng, e.accuracyM, e.startedAt, e.autoEndAt, t0, t0],
        );
        return e;
      });
      emit('events');
      return event;
    },

    /** Ends an active event. No-op (returns it unchanged) if it already ended. */
    async endEvent(id: Id, endedAt: number = now()): Promise<Event> {
      const e = await db.tx(async (t) => {
        const e = await getIn(t, id);
        if (!e) throw new NotFoundError('event', id);
        if (e.endedAt !== null) return e;
        await t.run('UPDATE events SET ended_at = ?, updated_at = ? WHERE id = ?', [
          endedAt,
          now(),
          id,
        ]);
        return (await getIn(t, id))!;
      });
      emit('events');
      return e;
    },

    /** Newest first, with the number of distinct people met. */
    async listEvents(): Promise<EventWithCount[]> {
      const rows = await db.all<EventRow & { people_count: number }>(
        `SELECT ev.*, (SELECT COUNT(DISTINCT e.person_id) FROM encounters e WHERE e.event_id = ev.id)
                AS people_count
           FROM events ev ORDER BY ev.started_at DESC`,
      );
      return rows.map((r) => ({ ...toEvent(r), peopleCount: r.people_count }));
    },

    async updateEvent(id: Id, patch: EventPatch): Promise<Event> {
      if (patch.name !== undefined && patch.name.trim() === '') {
        throw new RangeError('Event name is required');
      }
      const e = await db.tx(async (t) => {
        const { sql, params } = buildSet(patch, EVENT_COLUMNS);
        if (sql) {
          await t.run(`UPDATE events SET ${sql}, updated_at = ? WHERE id = ?`, [
            ...params,
            now(),
            id,
          ]);
        }
        const e = await getIn(t, id);
        if (!e) throw new NotFoundError('event', id);
        if (patch.name !== undefined || patch.placeName !== undefined) {
          await rebuildSearchText(t, await personIdsForEvent(t, id));
        }
        return e;
      });
      emit('events', 'people');
      return e;
    },

    /** Deletes the event. Its encounters stay, unfiled (ON DELETE SET NULL). */
    async deleteEvent(id: Id): Promise<void> {
      await db.tx(async (t) => {
        const people = await personIdsForEvent(t, id);
        await t.run('DELETE FROM events WHERE id = ?', [id]);
        await rebuildSearchText(t, people);
      });
      emit('events', 'encounters', 'people');
    },

    /** Distinct recent names for the start sheet's chips (SPEC §3.2). */
    async recentEventNames(limit = 5): Promise<string[]> {
      const rows = await db.all<{ name: string }>(
        `SELECT name FROM events GROUP BY name ORDER BY MAX(started_at) DESC LIMIT ?`,
        [limit],
      );
      return rows.map((r) => r.name);
    },
  };
}

export type EventsRepo = ReturnType<typeof createEventsRepo>;
