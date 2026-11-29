import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { canonicalProfileUrl, normalizeSlug } from './canonical';
import { isLinkedInHost, parseLinkedInPayload, type ParseResult } from './parse';
import { splitHttpUrl } from './strictUrl';

const profile = (slug: string): ParseResult => ({
  kind: 'profile',
  slug,
  canonicalUrl: canonicalProfileUrl(slug),
});
const invalid = (reason: string) => ({ kind: 'invalid', reason });

// SPEC §4.2.2: every listed case is a row here, plus hostile extras.
const cases: [name: string, input: string, expected: unknown][] = [
  ['plain URL', 'https://www.linkedin.com/in/aino-virtanen', profile('aino-virtanen')],
  ['trailing slash', 'https://www.linkedin.com/in/aino-virtanen/', profile('aino-virtanen')],
  [
    'query string',
    'https://www.linkedin.com/in/aino-virtanen?utm_source=share&utm_medium=member_ios',
    profile('aino-virtanen'),
  ],
  ['fragment dropped', 'https://www.linkedin.com/in/aino#top', profile('aino')],
  ['fi.linkedin.com', 'https://fi.linkedin.com/in/aino-virtanen', profile('aino-virtanen')],
  ['m.linkedin.com', 'https://m.linkedin.com/in/aino-virtanen', profile('aino-virtanen')],
  ['bare linkedin.com', 'https://linkedin.com/in/aino', profile('aino')],
  ['http://', 'http://www.linkedin.com/in/aino-virtanen', profile('aino-virtanen')],
  [
    'percent-encoded unicode',
    'https://www.linkedin.com/in/j%C3%A4rvinen-123',
    profile('järvinen-123'),
  ],
  [
    'NFD input is NFC-normalized',
    'https://www.linkedin.com/in/ja%CC%88rvinen',
    profile('järvinen'),
  ],
  ['uppercase slug', 'https://www.linkedin.com/in/Aino-VIRTANEN', profile('aino-virtanen')],
  ['uppercase host and scheme', 'HTTPS://WWW.LINKEDIN.COM/in/aino', profile('aino')],
  [
    'share text, sentence before and after',
    "Check out Aino Virtanen's profile on LinkedIn https://www.linkedin.com/in/aino-v and say hi!",
    profile('aino-v'),
  ],
  ['URL followed by a full stop', 'See https://www.linkedin.com/in/aino-v.', profile('aino-v')],
  ['URL in parentheses', 'me (https://www.linkedin.com/in/aino-v)', profile('aino-v')],
  [
    'first URL wins',
    'https://linkedin.com/in/first https://linkedin.com/in/second',
    profile('first'),
  ],
  ['/mwlite/in/x', 'https://www.linkedin.com/mwlite/in/x', profile('x')],
  ['/in/x/details/experience/', 'https://www.linkedin.com/in/x/details/experience/', profile('x')],
  [
    'legacy /pub/',
    'https://www.linkedin.com/pub/aino-virtanen/12/345/678',
    profile('pub/aino-virtanen/12/345/678'),
  ],
  ['scheme-less bare URL', 'www.linkedin.com/in/aino', profile('aino')],
  ['port is ignored', 'https://www.linkedin.com:443/in/aino', profile('aino')],
  ['trailing dot host', 'https://www.linkedin.com./in/aino', profile('aino')],
  ['surrounding whitespace', '  \n https://www.linkedin.com/in/aino \t', profile('aino')],
  [
    'company URL',
    'https://www.linkedin.com/company/reaktor/',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/company/reaktor/' },
  ],
  [
    'post URL',
    'https://www.linkedin.com/posts/aino_activity-123',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/posts/aino_activity-123' },
  ],
  [
    'feed',
    'https://www.linkedin.com/feed/',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/feed/' },
  ],
  [
    '/in/ with no slug',
    'https://www.linkedin.com/in/',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/in/' },
  ],
  [
    'non-profile linkedin subdomain',
    'https://developer.linkedin.com/in/x',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/in/x' },
  ],
  [
    'slug with a slash after decoding',
    'https://www.linkedin.com/in/a%2Fb',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/in/a%2Fb' },
  ],
  [
    'malformed percent-encoding',
    'https://www.linkedin.com/in/%E0%A4%A',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/in/%E0%A4%A' },
  ],
  [
    'incomplete legacy /pub/',
    'https://www.linkedin.com/pub/aino/12',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/pub/aino/12' },
  ],
  [
    'legacy /pub/ with a bad part',
    'https://www.linkedin.com/pub/aino/12/%2F/678',
    { kind: 'other-linkedin', url: 'https://www.linkedin.com/pub/aino/12/%2F/678' },
  ],
  ['lnkd.in short link', 'https://lnkd.in/abc', { kind: 'shortlink', url: 'https://lnkd.in/abc' }],
  [
    'lnkd.in over http, query dropped',
    'http://lnkd.in/abc?x=1',
    { kind: 'shortlink', url: 'https://lnkd.in/abc' },
  ],
  ['scheme-less lnkd.in', 'lnkd.in/abc', { kind: 'shortlink', url: 'https://lnkd.in/abc' }],
  // Hostile inputs (SPEC §7.2)
  ['linkedin.com.evil.io', 'https://linkedin.com.evil.io/in/x', invalid('not-linkedin')],
  ['evil.io/?u=linkedin.com/in/x', 'evil.io/?u=linkedin.com/in/x', invalid('not-linkedin')],
  ['evil-linkedin.com', 'https://evillinkedin.com/in/x', invalid('not-linkedin')],
  ['userinfo trick', 'https://www.linkedin.com@evil.io/in/x', invalid('not-linkedin')],
  ['userinfo with linkedin host', 'https://evil@www.linkedin.com/in/x', invalid('not-linkedin')],
  ['backslash trick', 'https://evil.io\\@www.linkedin.com/in/x', invalid('not-linkedin')],
  ['javascript:', 'javascript:alert(1)', invalid('not-linkedin')],
  ['data:', 'data:text/html,<script>alert(1)</script>', invalid('not-linkedin')],
  ['native scheme is not accepted', 'linkedin://in/aino', invalid('not-linkedin')],
  ['ftp', 'ftp://www.linkedin.com/in/x', invalid('not-linkedin')],
  ['unicode lookalike host', 'https://www.lіnkedin.com/in/x', invalid('not-linkedin')],
  ['IPv6 host', 'https://[::1]/in/x', invalid('not-linkedin')],
  ['empty host', 'https:///in/x', invalid('not-linkedin')],
  ['other site', 'https://example.com/in/aino', invalid('not-linkedin')],
  ['empty', '', invalid('empty')],
  ['whitespace only', '   \n ', invalid('empty')],
  [
    '3,000-character string',
    `https://www.linkedin.com/in/${'a'.repeat(3000)}`,
    invalid('too-long'),
  ],
  ['text with no URL', 'Aino from the robotics booth', invalid('no-url')],
  ['single word', 'aino', invalid('no-url')],
];

describe('parseLinkedInPayload', () => {
  it.each(cases)('%s', (_name, input, expected) => {
    expect(parseLinkedInPayload(input)).toEqual(expected);
  });

  it('accepts exactly 2,048 characters and rejects 2,049', () => {
    const prefix = 'https://www.linkedin.com/in/aino?x=';
    const ok = prefix + 'a'.repeat(2048 - prefix.length);
    expect(parseLinkedInPayload(ok)).toEqual(profile('aino'));
    expect(parseLinkedInPayload(ok + 'a')).toEqual(invalid('too-long'));
  });

  it('only ever returns canonical URLs on linkedin.com', () => {
    for (const [, input] of cases) {
      const r = parseLinkedInPayload(input);
      if (r.kind === 'profile' || r.kind === 'other-linkedin') {
        expect(r.kind === 'profile' ? r.canonicalUrl : r.url).toMatch(
          /^https:\/\/www\.linkedin\.com\//,
        );
      }
    }
  });

  const fixture = join(__dirname, '../../../fixtures/qr-payload.txt');
  (existsSync(fixture) ? it : it.skip)('parses the real QR payload fixture (T-002)', () => {
    const payload = readFileSync(fixture, 'utf8');
    expect(parseLinkedInPayload(payload)).toEqual(profile('test-person-1a2b3c4d'));
  });
});

describe('normalizeSlug', () => {
  it.each([
    ['aino', 'aino'],
    ['AINO', 'aino'],
    ['j%C3%A4rvinen', 'järvinen'],
    ['aino_v', 'aino_v'],
    ['', null],
    ['a b', null],
    ['%ZZ', null],
    ['a'.repeat(101), null],
  ])('%j -> %j', (raw, expected) => {
    expect(normalizeSlug(raw)).toBe(expected);
  });
});

describe('canonicalProfileUrl', () => {
  it('encodes unicode slugs', () => {
    expect(canonicalProfileUrl('järvinen-123')).toBe(
      'https://www.linkedin.com/in/j%C3%A4rvinen-123/',
    );
  });
  it('keeps the legacy pub path', () => {
    expect(canonicalProfileUrl('pub/aino/1/2/3')).toBe('https://www.linkedin.com/pub/aino/1/2/3/');
  });
});

describe('isLinkedInHost', () => {
  it.each([
    ['linkedin.com', true],
    ['www.linkedin.com', true],
    ['fi.linkedin.com', true],
    ['linkedin.com.evil.io', false],
    ['evillinkedin.com', false],
  ])('%s -> %s', (host, expected) => {
    expect(isLinkedInHost(host)).toBe(expected);
  });
});

describe('splitHttpUrl', () => {
  it('rejects control characters', () => {
    expect(splitHttpUrl('https://www.linkedin.com/in/a\u0000b')).toBeNull();
  });
  it('rejects a stray colon in the authority', () => {
    expect(splitHttpUrl('https://www.linkedin.com:abc/in/x')).toBeNull();
  });
  it('splits a normal URL', () => {
    expect(splitHttpUrl('HTTP://Fi.LinkedIn.com:8080/in/x?y#z')).toEqual({
      scheme: 'http',
      host: 'fi.linkedin.com',
      path: '/in/x',
    });
  });
});
