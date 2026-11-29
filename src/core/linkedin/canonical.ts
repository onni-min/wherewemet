const SLUG_CHARS = /^[\p{L}\p{N}\p{M}_-]+$/u;
const MAX_SLUG_LENGTH = 100; // LinkedIn custom URLs are 3–100 characters

/**
 * Normalizes one raw slug path segment (SPEC §4.2.1 rule 6): percent-decoded,
 * NFC, lowercased. Returns null if it isn't a plausible slug.
 */
export function normalizeSlug(raw: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const slug = decoded.normalize('NFC').toLowerCase();
  if (slug.length === 0 || slug.length > MAX_SLUG_LENGTH || !SLUG_CHARS.test(slug)) return null;
  return slug;
}

/**
 * `https://www.linkedin.com/in/<slug>/` (SPEC §4.2.1 rule 7).
 * Legacy slugs (`pub/<name>/<a>/<b>/<c>`) map to `https://www.linkedin.com/pub/.../`.
 */
export function canonicalProfileUrl(slug: string): string {
  if (slug.startsWith('pub/')) {
    return `https://www.linkedin.com/${slug.split('/').map(encodeURIComponent).join('/')}/`;
  }
  return `https://www.linkedin.com/in/${encodeURIComponent(slug)}/`;
}
