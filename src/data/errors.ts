import type { Event } from './types';

/** startEvent while another event is active (SPEC §3.2: UI offers "End X and start new"). */
export class ActiveEventExistsError extends Error {
  constructor(readonly active: Event) {
    super(`An event is already active: ${active.name}`);
    this.name = 'ActiveEventExistsError';
  }
}

export class NotFoundError extends Error {
  constructor(what: string, id: string) {
    super(`${what} not found: ${id}`);
    this.name = 'NotFoundError';
  }
}
