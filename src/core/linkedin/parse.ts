import { canonicalProfileUrl, normalizeSlug } from './canonical';
import { splitHttpUrl } from './strictUrl';

export type ParseResult =
  | { kind: 'profile'; slug: string; canonicalUrl: string }
  | { kind: 'shortlink'; url: string } // lnkd.in, needs resolving
  | { kind: 'other-linkedin'; url: string } // company page, post, event… (not a person)
  | { kind: 'invalid'; reason: 'empty' | 'too-long' | 'not-linkedin' | 'no-url' };

export const MAX_PAYLOAD_LENGTH = 2048;

const HTTP_IN_TEXT = /https?:\/\/[^\s<>"]+/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SCHEMELESS_HOST = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"»”’>]+$/u;

/** Parses a scanned QR payload or pasted text (SPEC §4.2). Pure; never throws. */
export function parseLinkedInPayload(input: string): ParseResult {
  const text = input.trim();
  if (text.length === 0) return invalid('empty');
  if (text.length > MAX_PAYLOAD_LENGTH) return invalid('too-long');

  const candidate = pickUrl(text);
  if (candidate === 'no-url' || candidate === 'not-linkedin') return invalid(candidate);

  const url = splitHttpUrl(candidate.replace(TRAILING_PUNCTUATION, ''));
  if (!url) return invalid('not-linkedin');

  if (url.host === 'lnkd.in' || url.host === 'www.lnkd.in') {
    return { kind: 'shortlink', url: `https://lnkd.in${url.path}` };
  }
  if (!isLinkedInHost(url.host)) return invalid('not-linkedin');

  const otherLinkedIn: ParseResult = {
    kind: 'other-linkedin',
    url: `https://www.linkedin.com${url.path}`,
  };
  if (!isProfileHost(url.host)) return otherLinkedIn;

  const slug = slugFromPath(url.path);
  if (!slug) return otherLinkedIn;
  return { kind: 'profile', slug, canonicalUrl: canonicalProfileUrl(slug) };
}

function pickUrl(text: string): string | 'no-url' | 'not-linkedin' {
  if (!/\s/.test(text)) {
    // A single token: treat it as a bare URL.
    if (/^https?:\/\//i.test(text)) return text;
    if (SCHEMELESS_HOST.test(text)) return `https://${text}`;
    if (HAS_SCHEME.test(text)) return 'not-linkedin'; // javascript:, data:, linkedin://, …
  }
  const found = HTTP_IN_TEXT.exec(text);
  return found ? found[0] : 'no-url';
}

/** Exact host or host-suffix match on a parsed host, never a substring check. */
export function isLinkedInHost(host: string): boolean {
  return host === 'linkedin.com' || host.endsWith('.linkedin.com');
}

function isProfileHost(host: string): boolean {
  return (
    host === 'linkedin.com' ||
    host === 'www.linkedin.com' ||
    host === 'm.linkedin.com' ||
    /^[a-z]{2}\.linkedin\.com$/.test(host)
  );
}

function slugFromPath(path: string): string | null {
  const segs = path.split('/').filter((s) => s.length > 0);
  const [a, b, c] = segs;
  if (a === 'in' && b !== undefined) return normalizeSlug(b);
  if (a === 'mwlite' && b === 'in' && c !== undefined) return normalizeSlug(c);
  if (a === 'pub' && segs.length >= 5) {
    const parts = segs.slice(1, 5).map(normalizeSlug);
    if (parts.some((p) => p === null)) return null;
    return `pub/${parts.join('/')}`;
  }
  return null;
}

function invalid(reason: Extract<ParseResult, { kind: 'invalid' }>['reason']): ParseResult {
  return { kind: 'invalid', reason };
}
