// Search normalization (SPEC §3.9): diacritics-insensitive, case-insensitive.

const COMBINING_MARKS = /\p{M}/gu;
const WHITESPACE = /\s+/g;

/** NFD, strip combining marks, lowercase, collapse whitespace, trim. "  Äino  Järvinen" → "aino jarvinen". */
export function normalizeForSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(WHITESPACE, ' ')
    .trim();
}

/** Normalized, non-empty query tokens. Compute once per keystroke, then use `matchesTokens`. */
export function queryTokens(query: string): string[] {
  const q = normalizeForSearch(query);
  return q === '' ? [] : q.split(' ');
}

/** True if every token is a substring of an already-normalized text. No tokens → true. */
export function matchesTokens(normalizedText: string, tokens: readonly string[]): boolean {
  return tokens.every((t) => normalizedText.includes(t));
}

/** True if every query token is a substring of the text. Both sides are normalized. */
export function matchesQuery(text: string, query: string): boolean {
  return matchesTokens(normalizeForSearch(text), queryTokens(query));
}
