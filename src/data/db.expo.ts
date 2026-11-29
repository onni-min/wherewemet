// expo-sqlite binding used by the app. SPEC §5.4.
// We don't use withExclusiveTransactionAsync: it opens a second connection, and
// PRAGMA foreign_keys is per connection and can't be enabled inside a transaction.
// createDb() serializes calls and manages BEGIN/SAVEPOINT on this one connection instead.
import { openDatabaseAsync, type SQLiteBindParams } from 'expo-sqlite';

import { createDb, type Db } from './db';

export const DB_NAME = 'wherewemet.db';

export async function openExpoDb(name = DB_NAME): Promise<Db> {
  const conn = await openDatabaseAsync(name);
  await conn.execAsync('PRAGMA journal_mode = WAL;');
  await conn.execAsync('PRAGMA foreign_keys = ON;');
  const bind = (params: unknown[]) => params as SQLiteBindParams;
  return createDb({
    exec: (sql) => conn.execAsync(sql),
    run: async (sql, params) => ({ changes: (await conn.runAsync(sql, bind(params))).changes }),
    get: async <T>(sql: string, params: unknown[]) =>
      (await conn.getFirstAsync<T>(sql, bind(params))) ?? undefined,
    all: <T>(sql: string, params: unknown[]) => conn.getAllAsync<T>(sql, bind(params)),
  });
}
