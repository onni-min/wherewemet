import type { ImportedConnectionInput } from '@/core/import/types';

import type { RepoContext } from './context';
import { type ImportedRow, toImported } from './rows';
import type { Id, ImportedConnection } from './types';

export type ImportResult = { imported: number; updated: number; skipped: number };

export function createImportsRepo(ctx: RepoContext) {
  const { db, newId, now, emit } = ctx;

  return {
    /**
     * Idempotent upsert by dedupe_key (SPEC §3.7-a). A field missing from a later import
     * never erases a value we already have. The first source is kept.
     * `skipped` counts rows without a first or last name.
     */
    async upsertImported(rows: readonly ImportedConnectionInput[]): Promise<ImportResult> {
      const result: ImportResult = { imported: 0, updated: 0, skipped: 0 };
      await db.tx(async (t) => {
        const ts = now();
        for (const row of rows) {
          const first = row.firstName.trim();
          const last = row.lastName.trim();
          if (!first || !last || !row.dedupeKey) {
            result.skipped++;
            continue;
          }
          const old = await t.get<ImportedRow>(
            'SELECT * FROM imported_connections WHERE dedupe_key = ?',
            [row.dedupeKey],
          );
          if (!old) {
            await t.run(
              `INSERT INTO imported_connections (id, source, dedupe_key, slug, first_name, last_name,
                 company, position, connected_on, person_id, imported_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
              [
                newId(),
                row.source,
                row.dedupeKey,
                row.slug ?? null,
                first,
                last,
                row.company ?? null,
                row.position ?? null,
                row.connectedOn ?? null,
                ts,
                ts,
              ],
            );
            result.imported++;
            continue;
          }
          const next = {
            slug: row.slug ?? old.slug,
            first_name: first,
            last_name: last,
            company: row.company ?? old.company,
            position: row.position ?? old.position,
            connected_on: row.connectedOn ?? old.connected_on,
          };
          const changed = (Object.keys(next) as (keyof typeof next)[]).some(
            (k) => next[k] !== old[k],
          );
          if (!changed) continue;
          await t.run(
            `UPDATE imported_connections SET slug = ?, first_name = ?, last_name = ?, company = ?,
               position = ?, connected_on = ?, updated_at = ? WHERE id = ?`,
            [
              next.slug,
              next.first_name,
              next.last_name,
              next.company,
              next.position,
              next.connected_on,
              ts,
              old.id,
            ],
          );
          result.updated++;
        }
      });
      if (result.imported || result.updated) emit('imported_connections');
      return result;
    },

    async listImported(): Promise<ImportedConnection[]> {
      const rows = await db.all<ImportedRow>(
        'SELECT * FROM imported_connections ORDER BY connected_on DESC, last_name, first_name, id',
      );
      return rows.map(toImported);
    },

    async linkImportedToPerson(importedId: Id, personId: Id | null): Promise<void> {
      await db.run('UPDATE imported_connections SET person_id = ?, updated_at = ? WHERE id = ?', [
        personId,
        now(),
        importedId,
      ]);
      emit('imported_connections');
    },
  };
}

export type ImportsRepo = ReturnType<typeof createImportsRepo>;
