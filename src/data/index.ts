// The data layer's single wiring point (T-005): the UI and tests both call createRepos.
import type { RepoContext } from './context';
import type { Db } from './db';
import { createEncountersRepo } from './encounters.repo';
import { createEventsRepo } from './events.repo';
import { dbEvents as defaultBus, type DbEvents, type TableName } from './events-bus';
import { createImportsRepo } from './imports.repo';
import { createPeopleRepo } from './people.repo';
import { createSettingsRepo } from './settings.repo';

export type RepoOptions = {
  /** UUID generator. The app passes expo-crypto's randomUUID (data can't import services). */
  newId: () => string;
  now?: () => number;
  bus?: DbEvents;
};

export function createRepos(db: Db, { newId, now = Date.now, bus = defaultBus }: RepoOptions) {
  const ctx: RepoContext = {
    db,
    newId,
    now,
    emit: (...tables: TableName[]) => bus.emit('change', { tables: [...new Set(tables)] }),
  };
  const settings = createSettingsRepo(ctx);
  return {
    db,
    settings,
    events: createEventsRepo(ctx, settings),
    people: createPeopleRepo(ctx),
    encounters: createEncountersRepo(ctx),
    imports: createImportsRepo(ctx),
  };
}

export type Repos = ReturnType<typeof createRepos>;

export type { Db } from './db';
export { ActiveEventExistsError, NotFoundError } from './errors';
export {
  createDbEvents,
  dbEvents,
  type DbChange,
  type DbEvents,
  type TableName,
} from './events-bus';
export { migrate } from './migrate';
export { SETTINGS_DEFAULTS, type Settings } from './settings.repo';
export * from './types';
