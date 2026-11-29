import { normalizeForSearch, queryTokens } from '@/core/text';

import type { RepoContext } from './context';
import type { Db } from './db';
import { NotFoundError } from './errors';
import { buildSet, type PersonRow, toPerson } from './rows';
import { rebuildSearchText } from './searchText';
import type { ConnectionStatus, Id, Person, PersonListItem } from './types';

export type CaptureInput = {
  slug?: string | null;
  pendingUrl?: string | null;
  displayName: string;
  company?: string | null;
  position?: string | null;
  notes?: string | null;
};

export type PersonPatch = Partial<
  Pick<
    Person,
    | 'slug'
    | 'pendingUrl'
    | 'displayName'
    | 'company'
    | 'position'
    | 'notes'
    | 'connectionStatus'
    | 'connectedOn'
  >
>;

const PERSON_COLUMNS: { [K in keyof Required<PersonPatch>]: string } = {
  slug: 'slug',
  pendingUrl: 'pending_url',
  displayName: 'display_name',
  company: 'company',
  position: 'position',
  notes: 'notes',
  connectionStatus: 'connection_status',
  connectedOn: 'connected_on',
};

export type PeopleFilters = {
  /** Has at least one encounter without an event. */
  unfiled?: boolean;
  /** No person notes and no encounter notes. */
  noNote?: boolean;
  /** connection_status is not 'connected'. */
  notConnected?: boolean;
  tag?: string;
};

/** Escapes LIKE wildcards; used with `ESCAPE '\'`. */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Tag normalization: trimmed, inner whitespace collapsed, empty dropped, case-insensitive dedupe. */
export function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = raw.replace(/\s+/g, ' ').trim();
    const key = normalizeForSearch(tag);
    if (tag === '' || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

export function createPeopleRepo(ctx: RepoContext) {
  const { db, newId, now, emit } = ctx;

  const getIn = async (q: Db, id: Id) => {
    const r = await q.get<PersonRow>('SELECT * FROM people WHERE id = ?', [id]);
    return r ? toPerson(r) : null;
  };
  const bySlugIn = async (q: Db, slug: string) => {
    const r = await q.get<PersonRow>('SELECT * FROM people WHERE slug = ?', [slug]);
    return r ? toPerson(r) : null;
  };

  return {
    getPerson: (id: Id) => getIn(db, id),
    findBySlug: (slug: string) => bySlugIn(db, slug),

    async findByPendingUrl(url: string): Promise<Person | null> {
      const r = await db.get<PersonRow>('SELECT * FROM people WHERE pending_url = ? LIMIT 1', [
        url,
      ]);
      return r ? toPerson(r) : null;
    },

    /**
     * Returns the existing person for this slug (or pending short link), or creates one
     * (SPEC §3.3-d: never two people with the same slug). An existing person's empty
     * display name is filled from the input; other fields are left alone.
     */
    async upsertFromCapture(input: CaptureInput): Promise<{ person: Person; created: boolean }> {
      const result = await db.tx(async (t) => {
        const slug = input.slug ?? null;
        const pendingUrl = slug ? null : (input.pendingUrl ?? null);
        let existing: Person | null = null;
        if (slug) existing = await bySlugIn(t, slug);
        else if (pendingUrl) {
          const r = await t.get<PersonRow>('SELECT * FROM people WHERE pending_url = ? LIMIT 1', [
            pendingUrl,
          ]);
          existing = r ? toPerson(r) : null;
        }
        if (existing) {
          const name = input.displayName.trim();
          if (existing.displayName === '' && name !== '') {
            await t.run('UPDATE people SET display_name = ?, updated_at = ? WHERE id = ?', [
              name,
              now(),
              existing.id,
            ]);
            await rebuildSearchText(t, [existing.id]);
          }
          return { person: (await getIn(t, existing.id))!, created: false };
        }
        const id = newId();
        const ts = now();
        await t.run(
          `INSERT INTO people (id, slug, pending_url, display_name, company, position, notes,
             connection_status, connected_on, search_text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unknown', NULL, '', ?, ?)`,
          [
            id,
            slug,
            pendingUrl,
            input.displayName.trim(),
            input.company ?? null,
            input.position ?? null,
            input.notes ?? null,
            ts,
            ts,
          ],
        );
        await rebuildSearchText(t, [id]);
        return { person: (await getIn(t, id))!, created: true };
      });
      emit('people');
      return result;
    },

    async updatePerson(id: Id, patch: PersonPatch): Promise<Person> {
      const p = await db.tx(async (t) => {
        const { sql, params } = buildSet(patch, PERSON_COLUMNS);
        if (sql)
          await t.run(`UPDATE people SET ${sql}, updated_at = ? WHERE id = ?`, [
            ...params,
            now(),
            id,
          ]);
        await rebuildSearchText(t, [id]);
        const p = await getIn(t, id);
        if (!p) throw new NotFoundError('person', id);
        return p;
      });
      emit('people');
      return p;
    },

    async getTags(id: Id): Promise<string[]> {
      const rows = await db.all<{ tag: string }>(
        'SELECT tag FROM person_tags WHERE person_id = ? ORDER BY tag',
        [id],
      );
      return rows.map((r) => r.tag);
    },

    /** Replaces the person's tags. */
    async setTags(id: Id, tags: readonly string[]): Promise<string[]> {
      const clean = normalizeTags(tags);
      await db.tx(async (t) => {
        if (!(await getIn(t, id))) throw new NotFoundError('person', id);
        await t.run('DELETE FROM person_tags WHERE person_id = ?', [id]);
        for (const tag of clean)
          await t.run('INSERT INTO person_tags (person_id, tag) VALUES (?, ?)', [id, tag]);
        await rebuildSearchText(t, [id]);
      });
      emit('person_tags', 'people');
      return clean;
    },

    /** All tags, most used first (filter chips, capture suggestions). */
    async listTags(): Promise<string[]> {
      const rows = await db.all<{ tag: string }>(
        'SELECT tag FROM person_tags GROUP BY tag ORDER BY COUNT(*) DESC, tag ASC',
      );
      return rows.map((r) => r.tag);
    },

    /** Deletes the person, their encounters and tags (cascade). */
    async deletePerson(id: Id): Promise<void> {
      await db.run('DELETE FROM people WHERE id = ?', [id]);
      emit('people', 'encounters', 'person_tags', 'imported_connections');
    },

    /**
     * Merges `dropId` into `keepId` (SPEC §3.4-b, §4.2.4): encounters, tags and import links
     * move over; keep's empty fields are filled from drop; notes are concatenated.
     */
    async mergePeople(keepId: Id, dropId: Id): Promise<Person> {
      if (keepId === dropId) throw new RangeError('Cannot merge a person into themselves');
      const merged = await db.tx(async (t) => {
        const keep = await getIn(t, keepId);
        const drop = await getIn(t, dropId);
        if (!keep) throw new NotFoundError('person', keepId);
        if (!drop) throw new NotFoundError('person', dropId);
        await t.run('UPDATE encounters SET person_id = ? WHERE person_id = ?', [keepId, dropId]);
        await t.run(
          'INSERT OR IGNORE INTO person_tags (person_id, tag) SELECT ?, tag FROM person_tags WHERE person_id = ?',
          [keepId, dropId],
        );
        await t.run('UPDATE imported_connections SET person_id = ? WHERE person_id = ?', [
          keepId,
          dropId,
        ]);
        await t.run('DELETE FROM people WHERE id = ?', [dropId]); // frees drop's slug (UNIQUE)
        const slug = keep.slug ?? drop.slug;
        const notes =
          [keep.notes, drop.notes].filter((n) => n && n.trim() !== '').join('\n\n') || null;
        const status: ConnectionStatus =
          keep.connectionStatus === 'connected' || drop.connectionStatus === 'connected'
            ? 'connected'
            : 'unknown';
        await t.run(
          `UPDATE people SET slug = ?, pending_url = ?, display_name = ?, company = ?, position = ?,
             notes = ?, connection_status = ?, connected_on = ?, updated_at = ? WHERE id = ?`,
          [
            slug,
            slug ? null : (keep.pendingUrl ?? drop.pendingUrl),
            keep.displayName || drop.displayName,
            keep.company ?? drop.company,
            keep.position ?? drop.position,
            notes,
            status,
            keep.connectedOn ?? drop.connectedOn,
            now(),
            keepId,
          ],
        );
        await rebuildSearchText(t, [keepId]);
        return (await getIn(t, keepId))!;
      });
      emit('people', 'encounters', 'person_tags', 'imported_connections');
      return merged;
    },

    /**
     * Search (SPEC §3.9): every query token must appear in search_text (diacritics- and
     * case-insensitive). Sorted by last encounter, newest first; people never met last.
     */
    async searchPeople(query = '', filters: PeopleFilters = {}): Promise<PersonListItem[]> {
      const where: string[] = [];
      const params: unknown[] = [];
      for (const token of queryTokens(query)) {
        where.push(`p.search_text LIKE ? ESCAPE '\\'`);
        params.push(`%${likeEscape(token)}%`);
      }
      if (filters.unfiled) {
        where.push(
          'EXISTS (SELECT 1 FROM encounters e WHERE e.person_id = p.id AND e.event_id IS NULL)',
        );
      }
      if (filters.noNote) {
        where.push(`COALESCE(TRIM(p.notes), '') = ''`);
        where.push(
          `NOT EXISTS (SELECT 1 FROM encounters e WHERE e.person_id = p.id AND COALESCE(TRIM(e.note), '') <> '')`,
        );
      }
      if (filters.notConnected) where.push(`p.connection_status <> 'connected'`);
      if (filters.tag !== undefined) {
        where.push(
          'EXISTS (SELECT 1 FROM person_tags pt WHERE pt.person_id = p.id AND pt.tag = ?)',
        );
        params.push(filters.tag);
      }
      const rows = await db.all<PersonRow & { last_met_at: number | null }>(
        `SELECT p.*, (SELECT MAX(e.met_at) FROM encounters e WHERE e.person_id = p.id) AS last_met_at
           FROM people p
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY last_met_at IS NULL, last_met_at DESC, p.created_at DESC, p.id`,
        params,
      );
      return rows.map((r) => ({ ...toPerson(r), lastMetAt: r.last_met_at }));
    },
  };
}

export type PeopleRepo = ReturnType<typeof createPeopleRepo>;
