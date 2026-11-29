// Change notifications (SPEC §5.3): every repository mutation emits the tables it touched.
// `useDbQuery` hooks (UI) re-run when a table they read changes. No Node 'events' module:
// it doesn't exist in React Native.

export type TableName =
  | 'events'
  | 'people'
  | 'encounters'
  | 'person_tags'
  | 'imported_connections'
  | 'dismissed_suggestions'
  | 'settings';

export type DbChange = { tables: TableName[] };
type Listener = (change: DbChange) => void;

export interface DbEvents {
  on(event: 'change', listener: Listener): () => void;
  emit(event: 'change', change: DbChange): void;
}

export function createDbEvents(): DbEvents {
  const listeners = new Set<Listener>();
  return {
    on: (_event, listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit: (_event, change) => {
      for (const l of [...listeners]) l(change);
    },
  };
}

/** The app-wide bus. Tests may pass their own to createRepos. */
export const dbEvents: DbEvents = createDbEvents();
