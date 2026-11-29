import { createDb, type DbDriver } from './db';
import { openNodeDb } from './db.node';
import { migrate } from './migrate';
import { migrations } from './migrations';

describe('createDb on better-sqlite3', () => {
  it('commits a transaction', async () => {
    const db = openNodeDb();
    await db.run('CREATE TABLE t (n INTEGER)');
    await db.tx(async (t) => {
      await t.run('INSERT INTO t VALUES (1)');
      await t.run('INSERT INTO t VALUES (2)');
    });
    expect(await db.all('SELECT n FROM t ORDER BY n')).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('rolls back on error and rethrows', async () => {
    const db = openNodeDb();
    await db.run('CREATE TABLE t (n INTEGER)');
    await expect(
      db.tx(async (t) => {
        await t.run('INSERT INTO t VALUES (1)');
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await db.get('SELECT COUNT(*) AS c FROM t')).toEqual({ c: 0 });
  });

  it('a failed nested tx rolls back only its savepoint', async () => {
    const db = openNodeDb();
    await db.run('CREATE TABLE t (n INTEGER)');
    await db.tx(async (t) => {
      await t.run('INSERT INTO t VALUES (1)');
      await t
        .tx(async (t2) => {
          await t2.run('INSERT INTO t VALUES (2)');
          throw new Error('inner');
        })
        .catch(() => undefined);
      await t.tx(async (t2) => {
        await t2.run('INSERT INTO t VALUES (3)');
      });
    });
    expect(await db.all('SELECT n FROM t ORDER BY n')).toEqual([{ n: 1 }, { n: 3 }]);
  });

  it('serializes top-level calls: nothing interleaves with a transaction', async () => {
    const log: string[] = [];
    const driver: DbDriver = {
      exec: async (sql) => {
        log.push(sql);
      },
      run: async (sql) => {
        log.push(sql);
        await new Promise((r) => setTimeout(r, 1));
        return { changes: 1 };
      },
      get: async () => undefined,
      all: async () => [],
    };
    const db = createDb(driver);
    const a = db.tx(async (t) => {
      await t.run('A1');
      await t.run('A2');
    });
    const b = db.run('B');
    await Promise.all([a, b]);
    expect(log).toEqual(['BEGIN IMMEDIATE', 'A1', 'A2', 'COMMIT', 'B']);
  });

  it('keeps going after a failed call', async () => {
    const db = openNodeDb();
    await expect(db.run('NOT SQL')).rejects.toThrow();
    expect(await db.get('SELECT 1 AS x')).toEqual({ x: 1 });
  });

  it('has foreign keys on', async () => {
    const db = openNodeDb();
    expect(await db.get('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
  });
});

describe('migrate', () => {
  it('applies every migration once and is idempotent', async () => {
    const db = openNodeDb();
    expect(await migrate(db, 1)).toEqual(migrations.map((m) => m.version));
    expect(await migrate(db, 2)).toEqual([]);
    expect(await db.all('SELECT version, applied_at FROM schema_migrations')).toEqual([
      { version: 1, applied_at: 1 },
    ]);
    const tables = await db.all<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual([
      'dismissed_suggestions',
      'encounters',
      'events',
      'imported_connections',
      'people',
      'person_tags',
      'schema_migrations',
      'settings',
    ]);
  });

  it('applies pending migrations in one transaction: a failure applies none', async () => {
    const db = openNodeDb();
    const bad = [
      ...migrations,
      { version: 2, name: 'ok', statements: ['CREATE TABLE x (a)'] },
      { version: 3, name: 'broken', statements: ['NOT SQL'] },
    ];
    await expect(migrate(db, 1, bad)).rejects.toThrow();
    expect(await db.all('SELECT version FROM schema_migrations')).toEqual([]);
    expect(
      await db.get("SELECT name FROM sqlite_master WHERE name IN ('x', 'events')"),
    ).toBeUndefined();
  });
});
