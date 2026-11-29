const MAX_SINGLE_TOKEN = 20;

/**
 * Pre-fills a display name from a slug (SPEC §4.2.3):
 * `aino-virtanen-3b2a1b14` → `Aino Virtanen`. Returns '' when there is no good guess.
 */
export function guessNameFromSlug(slug: string): string {
  // Legacy `pub/<name>/<a>/<b>/<c>`: the name is the first part.
  const base = slug.startsWith('pub/') ? (slug.split('/')[1] ?? '') : slug;
  const tokens = base.split('-').filter((t) => t.length > 0);
  const last = tokens[tokens.length - 1];
  if (last !== undefined && looksGenerated(last)) tokens.pop();
  if (tokens.length === 0) return '';
  if (tokens.length === 1 && tokens[0]!.length > MAX_SINGLE_TOKEN) return '';
  return tokens.map(capitalize).join(' ');
}

function looksGenerated(token: string): boolean {
  if (/^\d+$/.test(token)) return true; // any all-digit suffix ("aino-virtanen-2")
  if (token.length >= 6 && /\d/.test(token)) return true;
  return token.length >= 5 && /^[0-9a-f]+$/.test(token);
}

function capitalize(token: string): string {
  const [first = '', ...rest] = Array.from(token);
  return first.toUpperCase() + rest.join('');
}
