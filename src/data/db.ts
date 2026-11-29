// The Db interface (SPEC §5.4) and a shared wrapper that gives every driver the same
// transaction semantics:
// - All top-level calls go through one promise queue, so a transaction never interleaves
//   with other statements (expo-sqlite's async API would otherwise allow that).
// - `tx` is BEGIN IMMEDIATE … COMMIT; a nested `tx` on the inner handle is a SAVEPOINT.
//
// IMPORTANT: inside `db.tx(async (t) => …)` use only `t`. Calling the outer `db` from inside
// a transaction waits for the transaction to finish, which never happens (deadlock).

export interface Db {
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  get<T>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

/** What a concrete SQLite binding must provide. */
export interface DbDriver {
  exec(sql: string): Promise<void>;
  run(sql: string, params: unknown[]): Promise<{ changes: number }>;
  get<T>(sql: string, params: unknown[]): Promise<T | undefined>;
  all<T>(sql: string, params: unknown[]): Promise<T[]>;
}

export function createDb(driver: DbDriver): Db {
  let tail: Promise<unknown> = Promise.resolve();
  const serialize = <T>(task: () => Promise<T>): Promise<T> => {
    const result = tail.then(task, task);
    tail = result.catch(() => undefined);
    return result;
  };

  const inner = (depth: number): Db => ({
    run: (sql, params = []) => driver.run(sql, params),
    get: (sql, params = []) => driver.get(sql, params),
    all: (sql, params = []) => driver.all(sql, params),
    tx: async (fn) => {
      const sp = `sp_${depth}`;
      await driver.exec(`SAVEPOINT ${sp}`);
      try {
        const r = await fn(inner(depth + 1));
        await driver.exec(`RELEASE ${sp}`);
        return r;
      } catch (e) {
        await driver.exec(`ROLLBACK TO ${sp}`);
        await driver.exec(`RELEASE ${sp}`);
        throw e;
      }
    },
  });

  return {
    run: (sql, params = []) => serialize(() => driver.run(sql, params)),
    get: (sql, params = []) => serialize(() => driver.get(sql, params)),
    all: (sql, params = []) => serialize(() => driver.all(sql, params)),
    tx: (fn) =>
      serialize(async () => {
        await driver.exec('BEGIN IMMEDIATE');
        try {
          const r = await fn(inner(1));
          await driver.exec('COMMIT');
          return r;
        } catch (e) {
          await driver.exec('ROLLBACK');
          throw e;
        }
      }),
  };
}
