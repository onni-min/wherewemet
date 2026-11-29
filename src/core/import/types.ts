import type { LocalDate } from '../dates';

export type ImportSource = 'csv' | 'dma';

/** One normalized row from Connections.csv or a DMA CONNECTIONS snapshot (SPEC §4.4.5, §4.5). */
export interface ImportedConnectionInput {
  source: ImportSource;
  /** slug if a profile URL is present, else `name:` + normalized first|last|connectedOn. */
  dedupeKey: string;
  slug?: string;
  firstName: string;
  lastName: string;
  company?: string;
  position?: string;
  connectedOn?: LocalDate;
}
