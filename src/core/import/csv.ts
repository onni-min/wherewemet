// Connections.csv from LinkedIn's "Get a copy of your data" (SPEC §4.5).
import Papa from 'papaparse';

import { FIELD_FOR_KEY, keyOf, normalizeConnections, type RawConnection } from './common';
import type { ImportedConnectionInput } from './types';

export type CsvImport = {
  rows: ImportedConnectionInput[];
  /** Rows without a first name, last name or URL. */
  skipped: number;
  /** False if no `First Name` + `Last Name` header row was found (not a Connections.csv). */
  headerFound: boolean;
};

export function parseConnectionsCsv(text: string): CsvImport {
  const parsed = Papa.parse<string[]>(text.replace(/^﻿/, ''), {
    header: false,
    skipEmptyLines: 'greedy',
  });
  const table = parsed.data;
  // The export starts with "Notes" lines; find the header by name, not by line number.
  const headerIndex = table.findIndex((cells) => {
    const keys = cells.map(keyOf);
    return keys.includes('firstname') && keys.includes('lastname');
  });
  if (headerIndex === -1) return { rows: [], skipped: 0, headerFound: false };

  const fields = table[headerIndex]!.map((h) => FIELD_FOR_KEY[keyOf(h)]);
  const raw: RawConnection[] = table.slice(headerIndex + 1).map((cells) => {
    const r: RawConnection = {};
    fields.forEach((field, i) => {
      if (field && r[field] === undefined) r[field] = cells[i];
    });
    return r;
  });
  return { ...normalizeConnections(raw, 'csv', { requireUrl: true }), headerFound: true };
}
