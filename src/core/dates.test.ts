import { describeInZone } from './__tests__/tz';
import {
  addDays,
  daysBetween,
  detectDayFirst,
  localDateTimeToEpoch,
  parseConnectedOn,
  toLocalDate,
} from './dates';

describe('addDays', () => {
  it.each([
    ['2026-11-25', 1, '2026-11-26'],
    ['2026-02-28', 1, '2026-03-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2026-03-29', 1, '2026-03-30'], // DST change in Europe
    ['2026-10-25', -1, '2026-10-24'],
    ['2026-11-25', 0, '2026-11-25'],
    ['2026-11-25', 14, '2026-12-09'],
  ])('%s %+d -> %s', (date, n, expected) => {
    expect(addDays(date, n)).toBe(expected);
  });

  it.each(['2026-13-01', '2026-02-30', 'abc', '26-11-25', ''])('throws on %j', (bad) => {
    expect(() => addDays(bad, 1)).toThrow(RangeError);
  });
});

describe('daysBetween', () => {
  it.each([
    ['2026-11-25', '2026-11-27', 2],
    ['2026-11-27', '2026-11-25', -2],
    ['2026-03-28', '2026-03-30', 2],
    ['2026-12-31', '2027-01-01', 1],
  ])('%s -> %s = %d', (a, b, n) => {
    expect(daysBetween(a, b)).toBe(n);
  });
});

describe('parseConnectedOn', () => {
  it.each([
    ['25 Nov 2026', false, '2026-11-25'],
    ['25 nov 2026', false, '2026-11-25'],
    ['25 November 2026', false, '2026-11-25'],
    ['5 Sept 2026', false, '2026-09-05'],
    ['25-Nov-2026', false, '2026-11-25'],
    ['Nov 25, 2026', false, '2026-11-25'],
    ['Nov. 25 2026', false, '2026-11-25'],
    ['11/25/2026', false, '2026-11-25'],
    ['1/5/2026', false, '2026-01-05'],
    ['1/5/2026', true, '2026-05-01'],
    ['25/11/2026', true, '2026-11-25'],
    ['2026-11-25', false, '2026-11-25'],
    ['2026-11-25', true, '2026-11-25'],
    ['2026-11-25T08:00:00Z', false, '2026-11-25'],
    ['  25 Nov 2026  ', false, '2026-11-25'],
    ['29 Feb 2028', false, '2028-02-29'],
    // invalid
    ['29 Feb 2026', false, null],
    ['31 Apr 2026', false, null],
    ['13/25/2026', false, null], // month-first, month 13
    ['25/11/2026', false, null], // month-first, month 25
    ['11/25/2026', true, null], // day-first, month 25
    ['2026-02-30', false, null],
    ['25 Foo 2026', false, null],
    ['25 No 2026', false, null],
    ['Foo 25, 2026', false, null],
    ['yesterday', false, null],
    ['', false, null],
    ['25 Nov 1850', false, null],
  ])('%j (dayFirst=%s) -> %j', (raw, dayFirst, expected) => {
    expect(parseConnectedOn(raw, dayFirst)).toBe(expected);
  });

  it('defaults to month-first', () => {
    expect(parseConnectedOn('01/02/2026')).toBe('2026-01-02');
  });
});

describe('detectDayFirst', () => {
  it.each([
    [['11/25/2026', '01/02/2026'], false],
    [['01/02/2026', '25/11/2026'], true],
    [['25 Nov 2026', '2026-11-25'], false],
    [[], false],
  ])('%j -> %s', (dates, expected) => {
    expect(detectDayFirst(dates)).toBe(expected);
  });
});

describe('toLocalDate with an explicit zone', () => {
  const t = Date.UTC(2026, 10, 25, 22, 30); // 2026-11-25 22:30Z
  it.each([
    ['UTC', '2026-11-25'],
    ['Europe/Helsinki', '2026-11-26'],
    ['America/New_York', '2026-11-25'],
    ['Asia/Tokyo', '2026-11-26'],
  ])('%s -> %s', (tz, expected) => {
    expect(toLocalDate(t, tz)).toBe(expected);
  });
});

describe('device zone agrees with explicit zone', () => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  it.each([
    Date.UTC(2026, 10, 25, 21, 59),
    Date.UTC(2026, 10, 25, 22, 0),
    Date.UTC(2026, 2, 29, 0, 59),
    Date.UTC(2026, 2, 29, 1, 0),
    Date.UTC(2026, 9, 25, 0, 59),
    Date.UTC(2026, 9, 25, 1, 0),
  ])('%d', (t) => {
    expect(toLocalDate(t)).toBe(toLocalDate(t, zone));
  });
});

describeInZone('Europe/Helsinki')('Helsinki', () => {
  it('local midnight is 22:00Z in winter and 21:00Z in summer', () => {
    expect(localDateTimeToEpoch('2026-11-26', 0, 0)).toBe(Date.UTC(2026, 10, 25, 22, 0));
    expect(localDateTimeToEpoch('2026-06-15', 0, 0)).toBe(Date.UTC(2026, 5, 14, 21, 0));
  });
  it('a wall-clock time inside the spring-forward gap moves forward', () => {
    // 2026-03-29 03:30 doesn't exist in Helsinki; JS gives 04:30 EEST = 01:30Z.
    expect(localDateTimeToEpoch('2026-03-29', 3, 30)).toBe(Date.UTC(2026, 2, 29, 1, 30));
  });
});

describeInZone('UTC')('UTC', () => {
  it('local midnight is 00:00Z', () => {
    expect(localDateTimeToEpoch('2026-11-26', 0, 0)).toBe(Date.UTC(2026, 10, 26, 0, 0));
    expect(toLocalDate(Date.UTC(2026, 10, 25, 22, 30))).toBe('2026-11-25');
  });
});
