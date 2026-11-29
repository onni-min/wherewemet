// A deliberately strict http(s) URL splitter.
//
// Why not `new URL()`: in React Native the global URL is RN's regex polyfill
// (react-native/Libraries/Blob/URL.js), not WHATWG. It never throws, doesn't
// lowercase hosts, and reads `https://evil.io\@linkedin.com/` as host
// `linkedin.com` where WHATWG says `evil.io`. Tests in Node would pass while the
// phone behaved differently. This splitter gives the same answer everywhere and
// rejects anything ambiguous instead of guessing.

export type StrictUrl = {
  scheme: 'http' | 'https';
  /** Lowercased, without port or trailing dot. ASCII only. */
  host: string;
  /** Raw (still percent-encoded) path, '' or starting with '/'. */
  path: string;
};

const URL_SHAPE = /^(https?):\/\/([^/?#]*)([^?#]*)(?:\?[^#]*)?(?:#.*)?$/i;
const HOST_SHAPE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;
const FORBIDDEN = /[\u0000- \u007f\\]/;

export function splitHttpUrl(input: string): StrictUrl | null {
  if (FORBIDDEN.test(input)) return null;
  const m = URL_SHAPE.exec(input);
  if (!m) return null;
  const scheme = m[1]!.toLowerCase() as 'http' | 'https';
  let authority = m[2]!;
  const path = m[3]!;
  if (authority.includes('@')) return null; // userinfo: never legitimate in a profile link
  const port = /:(\d{1,5})$/.exec(authority);
  if (port) authority = authority.slice(0, -port[0].length);
  let host = authority.toLowerCase();
  if (host.endsWith('.')) host = host.slice(0, -1);
  if (!HOST_SHAPE.test(host)) return null; // also rejects IPv6, stray ':', non-ASCII, empty
  return { scheme, host, path };
}
