import type { Db } from './db';
import { migrations as allMigrations, type Migration } from './migrations';

/**
 * Applies pending migrations in one transaction and records them in schema_migrations.
 * Safe to call on every launch. Returns the versions it applied.
 */
export async function migrate(
  db: Db,
  now: number = Date.now(),
  migrations: readonly Migration[] = allMigrations,
): Promise<number[]> {
  await db.run(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)',
  );
  const done = new Set(
    (await db.all<{ version: number }>('SELECT version FROM schema_migrations')).map(
      (r) => r.version,
    ),
  );
  const pending = [...migrations]
    .sort((a, b) => a.version - b.version)
    .filter((m) => !done.has(m.version));
  if (pending.length === 0) return [];
  await db.tx(async (t) => {
    for (const m of pending) {
      for (const sql of m.statements) await t.run(sql);
      await t.run('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [
        m.version,
        now,
      ]);
    }
  });
  return pending.map((m) => m.version);
}
