import { detectDayFirst, parseConnectedOn } from '../dates';
import { parseLinkedInPayload } from '../linkedin/parse';
import { normalizeForSearch } from '../text';
import type { ImportedConnectionInput, ImportSource } from './types';

/** Raw string fields of one connection, before normalization. */
export type RawConnection = {
  firstName?: string;
  lastName?: string;
  url?: string;
  company?: string;
  position?: string;
  connectedOn?: string;
};

const clean = (s: string | undefined) => {
  const t = s?.replace(/\s+/g, ' ').trim();
  return t ? t : undefined;
};

/** Slug if a URL is present and is a profile (via T-003's parser), else name|name|date. */
export function dedupeKeyFor(r: {
  slug?: string;
  firstName: string;
  lastName: string;
  connectedOn?: string;
}) {
  if (r.slug) return r.slug;
  return `name:${normalizeForSearch(r.firstName)}|${normalizeForSearch(r.lastName)}|${r.connectedOn ?? ''}`;
}

/**
 * Normalizes raw rows. Date order (day-first or month-first) is decided once for the whole
 * batch (SPEC §4.5). Rows with no first or last name are dropped and counted.
 */
export function normalizeConnections(
  raw: readonly RawConnection[],
  source: ImportSource,
  opts: { requireUrl: boolean },
): { rows: ImportedConnectionInput[]; skipped: number } {
  const dayFirst = detectDayFirst(raw.map((r) => r.connectedOn ?? ''));
  const rows: ImportedConnectionInput[] = [];
  let skipped = 0;
  for (const r of raw) {
    const firstName = clean(r.firstName);
    const lastName = clean(r.lastName);
    const url = clean(r.url);
    if (!firstName || !lastName || (opts.requireUrl && !url)) {
      skipped++;
      continue;
    }
    const parsed = url ? parseLinkedInPayload(url) : undefined;
    const slug = parsed?.kind === 'profile' ? parsed.slug : undefined;
    const date = clean(r.connectedOn);
    const connectedOn = date ? (parseConnectedOn(date, dayFirst) ?? undefined) : undefined;
    const row: ImportedConnectionInput = {
      source,
      dedupeKey: dedupeKeyFor({ slug, firstName, lastName, connectedOn }),
      firstName,
      lastName,
    };
    if (slug) row.slug = slug;
    const company = clean(r.company);
    const position = clean(r.position);
    if (company) row.company = company;
    if (position) row.position = position;
    if (connectedOn) row.connectedOn = connectedOn;
    rows.push(row);
  }
  return { rows, skipped };
}

/** "First Name", "first_name", "firstName" → "firstname". */
export const keyOf = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Normalized column/key name → RawConnection field. `Email Address` is deliberately absent. */
export const FIELD_FOR_KEY: Readonly<Record<string, keyof RawConnection>> = {
  firstname: 'firstName',
  lastname: 'lastName',
  url: 'url',
  profileurl: 'url',
  company: 'company',
  position: 'position',
  connectedon: 'connectedOn',
};
