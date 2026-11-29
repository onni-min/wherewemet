// Maintains people.search_text (SPEC §5.3): name, company, position, notes, tags,
// encounter notes, event names and place names, normalized for search (§3.9).
import { normalizeForSearch } from '@/core/text';

import type { Db } from './db';

export async function rebuildSearchText(q: Db, personIds: Iterable<string>): Promise<void> {
  for (const id of new Set(personIds)) {
    const p = await q.get<{
      display_name: string;
      company: string | null;
      position: string | null;
      notes: string | null;
    }>('SELECT display_name, company, position, notes FROM people WHERE id = ?', [id]);
    if (!p) continue;
    const tags = await q.all<{ tag: string }>('SELECT tag FROM person_tags WHERE person_id = ?', [
      id,
    ]);
    const enc = await q.all<{
      note: string | null;
      name: string | null;
      place_name: string | null;
    }>(
      `SELECT e.note, ev.name, ev.place_name
         FROM encounters e LEFT JOIN events ev ON ev.id = e.event_id
        WHERE e.person_id = ?`,
      [id],
    );
    const parts = [
      p.display_name,
      p.company,
      p.position,
      p.notes,
      ...tags.map((t) => t.tag),
      ...enc.flatMap((e) => [e.note, e.name, e.place_name]),
    ];
    const text = normalizeForSearch([...new Set(parts.filter((x): x is string => !!x))].join(' '));
    await q.run('UPDATE people SET search_text = ? WHERE id = ?', [text, id]);
  }
}

export async function personIdsForEvent(q: Db, eventId: string): Promise<string[]> {
  const rows = await q.all<{ person_id: string }>(
    'SELECT DISTINCT person_id FROM encounters WHERE event_id = ?',
    [eventId],
  );
  return rows.map((r) => r.person_id);
}
