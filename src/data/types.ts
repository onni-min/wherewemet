import type { LocalDate } from '@/core/dates';
import type { ImportSource } from '@/core/import/types';

export type Id = string;

export type Event = {
  id: Id;
  name: string;
  placeName: string | null;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  startedAt: number;
  endedAt: number | null;
  autoEndAt: number;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
};

export type EventWithCount = Event & { peopleCount: number };

export type ConnectionStatus = 'unknown' | 'connected';

export type Person = {
  id: Id;
  slug: string | null;
  pendingUrl: string | null;
  displayName: string;
  company: string | null;
  position: string | null;
  notes: string | null;
  connectionStatus: ConnectionStatus;
  connectedOn: LocalDate | null;
  searchText: string;
  createdAt: number;
  updatedAt: number;
};

export type PersonListItem = Person & { lastMetAt: number | null };

export type EncounterSource = 'qr' | 'paste' | 'manual' | 'share' | 'suggestion';

export type Encounter = {
  id: Id;
  personId: Id;
  eventId: Id | null;
  metAt: number;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  source: EncounterSource;
  note: string | null;
  createdAt: number;
  updatedAt: number;
};

/** An encounter with its person, for an event's people list (capture order). */
export type EventEncounter = Encounter & {
  person: Pick<Person, 'id' | 'slug' | 'displayName' | 'company' | 'position' | 'connectionStatus'>;
};

/** An encounter with its event's name and place, for a person's timeline. */
export type PersonEncounter = Encounter & {
  eventName: string | null;
  eventPlaceName: string | null;
};

export type ImportedConnection = {
  id: Id;
  source: ImportSource;
  dedupeKey: string;
  slug: string | null;
  firstName: string;
  lastName: string;
  company: string | null;
  position: string | null;
  connectedOn: LocalDate | null;
  personId: Id | null;
  importedAt: number;
  updatedAt: number;
};

export type Location = { lat: number; lng: number; accuracyM: number | null };
