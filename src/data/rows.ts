// snake_case rows ↔ camelCase domain objects. Only repositories use this.
import type {
  Encounter,
  EncounterSource,
  Event,
  ImportedConnection,
  Person,
  ConnectionStatus,
} from './types';

export type EventRow = {
  id: string;
  name: string;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
  accuracy_m: number | null;
  started_at: number;
  ended_at: number | null;
  auto_end_at: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
};

export const toEvent = (r: EventRow): Event => ({
  id: r.id,
  name: r.name,
  placeName: r.place_name,
  lat: r.lat,
  lng: r.lng,
  accuracyM: r.accuracy_m,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  autoEndAt: r.auto_end_at,
  notes: r.notes,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export type PersonRow = {
  id: string;
  slug: string | null;
  pending_url: string | null;
  display_name: string;
  company: string | null;
  position: string | null;
  notes: string | null;
  connection_status: string;
  connected_on: string | null;
  search_text: string;
  created_at: number;
  updated_at: number;
};

export const toPerson = (r: PersonRow): Person => ({
  id: r.id,
  slug: r.slug,
  pendingUrl: r.pending_url,
  displayName: r.display_name,
  company: r.company,
  position: r.position,
  notes: r.notes,
  connectionStatus: r.connection_status as ConnectionStatus,
  connectedOn: r.connected_on,
  searchText: r.search_text,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export type EncounterRow = {
  id: string;
  person_id: string;
  event_id: string | null;
  met_at: number;
  lat: number | null;
  lng: number | null;
  accuracy_m: number | null;
  source: string;
  note: string | null;
  created_at: number;
  updated_at: number;
};

export const toEncounter = (r: EncounterRow): Encounter => ({
  id: r.id,
  personId: r.person_id,
  eventId: r.event_id,
  metAt: r.met_at,
  lat: r.lat,
  lng: r.lng,
  accuracyM: r.accuracy_m,
  source: r.source as EncounterSource,
  note: r.note,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export type ImportedRow = {
  id: string;
  source: string;
  dedupe_key: string;
  slug: string | null;
  first_name: string;
  last_name: string;
  company: string | null;
  position: string | null;
  connected_on: string | null;
  person_id: string | null;
  imported_at: number;
  updated_at: number;
};

export const toImported = (r: ImportedRow): ImportedConnection => ({
  id: r.id,
  source: r.source as ImportedConnection['source'],
  dedupeKey: r.dedupe_key,
  slug: r.slug,
  firstName: r.first_name,
  lastName: r.last_name,
  company: r.company,
  position: r.position,
  connectedOn: r.connected_on,
  personId: r.person_id,
  importedAt: r.imported_at,
  updatedAt: r.updated_at,
});

/** Builds `SET a = ?, b = ?` from a patch, using a field → column map. Column names never come from input. */
export function buildSet<P extends object>(
  patch: P,
  columns: { [K in keyof P]-?: string },
): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];
  for (const key of Object.keys(columns) as (keyof P)[]) {
    if (key in patch && patch[key] !== undefined) {
      parts.push(`${columns[key]} = ?`);
      params.push(patch[key]);
    }
  }
  return { sql: parts.join(', '), params };
}
