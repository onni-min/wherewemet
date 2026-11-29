import { createDbEvents, type DbChange } from '../events-bus';
import { createRepos } from '../index';
import { migrate } from '../migrate';
import { type NodeDb, openNodeDb } from '../db.node';

/** A migrated in-memory DB with deterministic ids and a controllable clock. */
export async function setup(start = Date.UTC(2026, 10, 28, 18, 0)) {
  const db: NodeDb = openNodeDb();
  await migrate(db, start);
  let n = 0;
  const clock = { t: start };
  const bus = createDbEvents();
  const changes: DbChange[] = [];
  bus.on('change', (c) => changes.push(c));
  const repos = createRepos(db, {
    newId: () => `id-${String(++n).padStart(4, '0')}`,
    now: () => clock.t,
    bus,
  });
  return { db, repos, clock, changes };
}

export const HOUR = 3_600_000;
