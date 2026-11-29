import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { dedupeKeyFor } from './common';
import { parseDmaConnections } from './dma';

// Assumed shape (SPEC §4.4.5) until T-002's fixture exists.
const page = {
  paging: { start: 0, count: 10, links: [] },
  elements: [
    {
      snapshotDomain: 'CONNECTIONS',
      snapshotData: [
        {
          'First Name': 'Aino',
          'Last Name': 'Virtanen',
          URL: 'https://www.linkedin.com/in/aino-virtanen-3b2a1b14',
          'Email Address': 'aino@example.com',
          Company: 'Reaktor',
          Position: 'Engineer',
          'Connected On': '25 Nov 2026',
          'Something New': 'ignored',
        },
        { 'first name': 'Mikko', 'LAST NAME': 'K', 'connected on': '26 Nov 2026' },
        {
          First_Name: 'Liisa',
          lastName: 'Ö',
          url: 'https://fi.linkedin.com/in/liisa',
          company: 42,
        },
        { 'First Name': '', 'Last Name': 'Nobody' },
        'not an object',
        null,
      ],
    },
  ],
};

describe('parseDmaConnections', () => {
  it('maps keys case-insensitively and ignores unknown ones and email', () => {
    const rows = parseDmaConnections(page);
    expect(rows).toEqual([
      {
        source: 'dma',
        dedupeKey: 'aino-virtanen-3b2a1b14',
        slug: 'aino-virtanen-3b2a1b14',
        firstName: 'Aino',
        lastName: 'Virtanen',
        company: 'Reaktor',
        position: 'Engineer',
        connectedOn: '2026-11-25',
      },
      {
        source: 'dma',
        dedupeKey: 'name:mikko|k|2026-11-26',
        firstName: 'Mikko',
        lastName: 'K',
        connectedOn: '2026-11-26',
      },
      {
        source: 'dma',
        dedupeKey: 'liisa',
        slug: 'liisa',
        firstName: 'Liisa',
        lastName: 'Ö',
        company: '42',
      },
    ]);
    expect(JSON.stringify(rows)).not.toContain('example.com');
  });

  it.each([
    ['null', null],
    ['a string', 'x'],
    ['no elements', { paging: {} }],
    ['empty elements', { elements: [] }],
    ['element without snapshotData', { elements: [{ snapshotDomain: 'CONNECTIONS' }] }],
  ])('tolerates %s', (_n, json) => {
    expect(parseDmaConnections(json)).toEqual([]);
  });

  it('accepts a bare element or a bare row array', () => {
    const row = { 'First Name': 'A', 'Last Name': 'B', URL: 'https://linkedin.com/in/ab' };
    expect(parseDmaConnections({ snapshotData: [row] })).toHaveLength(1);
    expect(parseDmaConnections([row])).toHaveLength(1);
    expect(parseDmaConnections([{ snapshotData: [row] }])).toHaveLength(1);
  });

  it('decides day-first per page', () => {
    const rows = parseDmaConnections({
      snapshotData: [
        { 'First Name': 'A', 'Last Name': 'B', 'Connected On': '01/02/2026' },
        { 'First Name': 'C', 'Last Name': 'D', 'Connected On': '25/11/2026' },
      ],
    });
    expect(rows.map((r) => r.connectedOn)).toEqual(['2026-02-01', '2026-11-25']);
  });

  const fixture = join(__dirname, '../../../fixtures/dma-connections.sample.json');
  (existsSync(fixture) ? it : it.skip)('parses the real snapshot sample (T-002)', () => {
    const rows = parseDmaConnections(JSON.parse(readFileSync(fixture, 'utf8')));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.firstName).not.toBe('');
  });
});

describe('dedupeKeyFor', () => {
  it('prefers the slug, else normalized names and date', () => {
    expect(dedupeKeyFor({ slug: 's', firstName: 'A', lastName: 'B' })).toBe('s');
    expect(dedupeKeyFor({ firstName: 'Äino', lastName: 'JÄRVINEN' })).toBe('name:aino|jarvinen|');
  });
});
