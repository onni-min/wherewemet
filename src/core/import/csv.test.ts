import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseConnectionsCsv } from './csv';

// Hand-written sample in the shape SPEC §4.1 describes (no real people).
const PREAMBLE =
  'Notes:\n' +
  '"When exporting your connection data, you may notice that some of the email addresses are missing. ' +
  'You will only see email addresses for connections who have allowed their connections to see or ' +
  'download their email address using this setting https://www.linkedin.com/psettings/privacy/email. ' +
  'You can learn more here: https://www.linkedin.com/help/linkedin/answer/261"\n\n';
const HEADER = 'First Name,Last Name,URL,Email Address,Company,Position,Connected On\n';

describe('parseConnectionsCsv', () => {
  it('skips the preamble and maps columns by name', () => {
    const csv =
      PREAMBLE +
      HEADER +
      'Aino,Virtanen,https://www.linkedin.com/in/aino-virtanen-3b2a1b14,aino@example.com,Reaktor,"Engineer, Robotics",25 Nov 2026\n' +
      'Matti,Järvinen,https://www.linkedin.com/in/j%C3%A4rvinen-m,,,,24 Nov 2026\n';
    const r = parseConnectionsCsv(csv);
    expect(r.headerFound).toBe(true);
    expect(r.skipped).toBe(0);
    expect(r.rows).toEqual([
      {
        source: 'csv',
        dedupeKey: 'aino-virtanen-3b2a1b14',
        slug: 'aino-virtanen-3b2a1b14',
        firstName: 'Aino',
        lastName: 'Virtanen',
        company: 'Reaktor',
        position: 'Engineer, Robotics',
        connectedOn: '2026-11-25',
      },
      {
        source: 'csv',
        dedupeKey: 'järvinen-m',
        slug: 'järvinen-m',
        firstName: 'Matti',
        lastName: 'Järvinen',
        connectedOn: '2026-11-24',
      },
    ]);
  });

  it('never keeps the email address (data minimisation)', () => {
    const r = parseConnectionsCsv(
      HEADER + 'A,B,https://www.linkedin.com/in/ab,secret@example.com,,,25 Nov 2026\n',
    );
    expect(JSON.stringify(r)).not.toContain('secret');
  });

  it('handles a BOM, CRLF, embedded newlines and quotes', () => {
    const csv =
      '﻿' +
      (PREAMBLE + HEADER).replace(/\n/g, '\r\n') +
      'Aino,Virtanen,https://www.linkedin.com/in/aino,,"Reaktor ""Labs""","Line one\r\nline two",25 Nov 2026\r\n';
    const r = parseConnectionsCsv(csv);
    expect(r.rows[0]).toMatchObject({ company: 'Reaktor "Labs"', position: 'Line one line two' });
  });

  it('matches headers case-insensitively in any order', () => {
    const csv =
      'connected on,URL,last name,FIRST NAME\n25 Nov 2026,https://linkedin.com/in/x,B,A\n';
    expect(parseConnectionsCsv(csv).rows).toEqual([
      {
        source: 'csv',
        dedupeKey: 'x',
        slug: 'x',
        firstName: 'A',
        lastName: 'B',
        connectedOn: '2026-11-25',
      },
    ]);
  });

  it('skips and counts rows without a first name, last name or URL', () => {
    const csv =
      HEADER +
      ',Virtanen,https://www.linkedin.com/in/a,,,,25 Nov 2026\n' +
      'Aino,,https://www.linkedin.com/in/b,,,,25 Nov 2026\n' +
      'Aino,Virtanen,,,,,25 Nov 2026\n' +
      'Ok,Row,https://www.linkedin.com/in/ok,,,,25 Nov 2026\n' +
      '\n,,,,,,\n';
    const r = parseConnectionsCsv(csv);
    expect(r.rows.map((x) => x.slug)).toEqual(['ok']);
    expect(r.skipped).toBe(3);
  });

  it('a non-profile URL keeps the row, deduped by name and date', () => {
    const r = parseConnectionsCsv(
      HEADER + 'Aino,Virtanen,https://www.linkedin.com/company/x,,,,25 Nov 2026\n',
    );
    expect(r.rows[0]).toEqual({
      source: 'csv',
      dedupeKey: 'name:aino|virtanen|2026-11-25',
      firstName: 'Aino',
      lastName: 'Virtanen',
      connectedOn: '2026-11-25',
    });
  });

  it('an unparseable date leaves connectedOn out but keeps the row', () => {
    const r = parseConnectionsCsv(HEADER + 'A,B,https://www.linkedin.com/in/ab,,,,someday\n');
    expect(r.rows[0]).not.toHaveProperty('connectedOn');
  });

  it('month-first file (no first number above 12)', () => {
    const r = parseConnectionsCsv(
      HEADER +
        'A,B,https://linkedin.com/in/a,,,,01/02/2026\nC,D,https://linkedin.com/in/c,,,,11/25/2026\n',
    );
    expect(r.rows.map((x) => x.connectedOn)).toEqual(['2026-01-02', '2026-11-25']);
  });

  it('day-first file (some first number above 12)', () => {
    const r = parseConnectionsCsv(
      HEADER +
        'A,B,https://linkedin.com/in/a,,,,01/02/2026\nC,D,https://linkedin.com/in/c,,,,25/11/2026\n',
    );
    expect(r.rows.map((x) => x.connectedOn)).toEqual(['2026-02-01', '2026-11-25']);
  });

  it('ISO dates', () => {
    expect(
      parseConnectionsCsv(HEADER + 'A,B,https://linkedin.com/in/a,,,,2026-11-25\n').rows[0]
        ?.connectedOn,
    ).toBe('2026-11-25');
  });

  it.each([
    ['empty', ''],
    ['not a connections file', 'foo,bar\n1,2\n'],
    ['only a preamble', PREAMBLE],
  ])('%s → headerFound false', (_n, text) => {
    expect(parseConnectionsCsv(text)).toEqual({ rows: [], skipped: 0, headerFound: false });
  });

  it('a header with no rows', () => {
    expect(parseConnectionsCsv(PREAMBLE + HEADER)).toEqual({
      rows: [],
      skipped: 0,
      headerFound: true,
    });
  });

  const fixture = join(__dirname, '../../../fixtures/connections.sample.csv');
  (existsSync(fixture) ? it : it.skip)('parses the real export sample (T-002)', () => {
    const r = parseConnectionsCsv(readFileSync(fixture, 'utf8'));
    expect(r.headerFound).toBe(true);
    expect(r.rows).toHaveLength(3);
    for (const row of r.rows) {
      expect(row.firstName).not.toBe('');
      expect(row.connectedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
