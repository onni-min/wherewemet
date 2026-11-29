import Database from 'better-sqlite3';

// T-001: proves the native better-sqlite3 module loads in the node Jest project.
// T-005 builds src/data/db.node.ts on top of it (SPEC §5.4).
describe('better-sqlite3', () => {
  it('opens an in-memory database and runs a query', () => {
    const db = new Database(':memory:');
    db.pragma('foreign_keys = ON');
    db.exec('CREATE TABLE t (id TEXT PRIMARY KEY, n INTEGER NOT NULL)');
    db.prepare('INSERT INTO t (id, n) VALUES (?, ?)').run('a', 1);
    expect(db.prepare('SELECT n FROM t WHERE id = ?').get('a')).toEqual({ n: 1 });
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
    db.close();
  });
});
