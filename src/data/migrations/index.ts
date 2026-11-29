// Ordered list of migrations. Append new ones at the end (PROTOCOL §6: the number is
// max(existing) + 1 on main at merge time).
import m0001 from './0001_init';
import type { Migration } from './types';

export const migrations: readonly Migration[] = [m0001];
export type { Migration } from './types';
