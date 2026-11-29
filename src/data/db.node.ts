// better-sqlite3 binding (dev dependency, used only by Jest). SPEC §5.4.
import Database from 'better-sqlite3';

import { createDb, type Db } from './db';

export type NodeDb = Db & { close(): void };

export function openNodeDb(filename = ':memory:'): NodeDb {
  const raw = new Database(filename);
  raw.pragma('journal_mode = WAL');
  raw.pragma('foreign_keys = ON');
  const db = createDb({
    exec: async (sql) => {
      raw.exec(sql);
    },
    run: async (sql, params) => ({ changes: raw.prepare(sql).run(...params).changes }),
    get: async <T>(sql: string, params: unknown[]) =>
      raw.prepare(sql).get(...params) as T | undefined,
    all: async <T>(sql: string, params: unknown[]) => raw.prepare(sql).all(...params) as T[],
  });
  return { ...db, close: () => raw.close() };
}
