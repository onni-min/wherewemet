import type { Db } from './db';
import type { TableName } from './events-bus';

export type RepoContext = {
  db: Db;
  newId: () => string;
  now: () => number;
  emit: (...tables: TableName[]) => void;
};
