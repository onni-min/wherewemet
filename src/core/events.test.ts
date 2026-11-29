import { describeInZone } from './__tests__/tz';
import { localDateTimeToEpoch } from './dates';
import {
  computeAutoEnd,
  effectiveEndedAt,
  eventLocalDateWindow,
  isExpired,
  nextMorningReminder,
} from './events';

const H = 3_600_000;
const at = (date: string, h: number, m = 0) => localDateTimeToEpoch(date, h, m);

describe('computeAutoEnd', () => {
  it('defaults to 12 h of real time', () => {
    expect(computeAutoEnd(1_000)).toBe(1_000 + 12 * H);
    expect(computeAutoEnd(1_000, 6)).toBe(1_000 + 6 * H);
  });
});

describe('isExpired / effectiveEndedAt', () => {
  const start = at('2026-11-28', 20);
  const active = { startedAt: start, endedAt: null, autoEndAt: start + 12 * H };
  const ended = { startedAt: start, endedAt: start + 2 * H, autoEndAt: start + 12 * H };

  it('an active event before auto-end', () => {
    expect(isExpired(active, start + 11 * H)).toBe(false);
    expect(effectiveEndedAt(active, start + 11 * H)).toBeNull();
  });
  it('an active event at and after auto-end ends at autoEndAt, not now', () => {
    expect(isExpired(active, start + 12 * H)).toBe(true);
    expect(effectiveEndedAt(active, start + 12 * H)).toBe(active.autoEndAt);
    expect(effectiveEndedAt(active, start + 40 * H)).toBe(active.autoEndAt);
  });
  it('a manually ended event keeps its end time', () => {
    expect(isExpired(ended, start + 40 * H)).toBe(false);
    expect(effectiveEndedAt(ended, start + 40 * H)).toBe(ended.endedAt);
  });
});

describe('eventLocalDateWindow', () => {
  it('an event crossing midnight covers start date to end date + 1', () => {
    const e = { startedAt: at('2026-11-28', 22), endedAt: at('2026-11-29', 2), autoEndAt: 0 };
    expect(eventLocalDateWindow(e)).toEqual(['2026-11-28', '2026-11-30']);
  });
  it('a same-day event still gets the next day', () => {
    const e = { startedAt: at('2026-11-28', 18), endedAt: at('2026-11-28', 21), autoEndAt: 0 };
    expect(eventLocalDateWindow(e)).toEqual(['2026-11-28', '2026-11-29']);
  });
  it('an active event uses autoEndAt', () => {
    const s = at('2026-11-28', 20);
    const e = { startedAt: s, endedAt: null, autoEndAt: computeAutoEnd(s) };
    expect(eventLocalDateWindow(e)).toEqual(['2026-11-28', '2026-11-30']);
  });
  it('accepts an explicit zone', () => {
    const e = {
      startedAt: Date.UTC(2026, 10, 28, 21, 0),
      endedAt: Date.UTC(2026, 10, 28, 23, 0),
      autoEndAt: 0,
    };
    expect(eventLocalDateWindow(e, 'UTC')).toEqual(['2026-11-28', '2026-11-29']);
    expect(eventLocalDateWindow(e, 'Europe/Helsinki')).toEqual(['2026-11-28', '2026-11-30']);
  });
});

describe('nextMorningReminder', () => {
  it('after a late night: 10:00 the same calendar day', () => {
    const end = at('2026-11-29', 2);
    expect(nextMorningReminder(end, '10:00', end)).toBe(at('2026-11-29', 10));
  });
  it('after an evening: 10:00 the next day', () => {
    const end = at('2026-11-28', 22);
    expect(nextMorningReminder(end, '10:00', end)).toBe(at('2026-11-29', 10));
  });
  it('ending exactly at the reminder time schedules the next day', () => {
    const end = at('2026-11-29', 10);
    expect(nextMorningReminder(end, '10:00', end)).toBe(at('2026-11-30', 10));
  });
  it('is skipped when under 2 h away', () => {
    const end = at('2026-11-29', 8, 1);
    expect(nextMorningReminder(end, '10:00', end)).toBeNull();
  });
  it('exactly 2 h away still counts', () => {
    const end = at('2026-11-29', 8);
    expect(nextMorningReminder(end, '10:00', end)).toBe(at('2026-11-29', 10));
  });
  it('an auto-end applied late, with the reminder already past, is skipped', () => {
    const end = at('2026-11-28', 11);
    expect(nextMorningReminder(end, '10:00', at('2026-11-29', 15))).toBeNull();
  });
  it('honours a custom time', () => {
    const end = at('2026-11-29', 1);
    expect(nextMorningReminder(end, '9:30', end)).toBe(at('2026-11-29', 9, 30));
  });
  it.each(['', 'abc', '24:00', '10:60', '10'])('an invalid time %j falls back to 10:00', (t) => {
    const end = at('2026-11-29', 2);
    expect(nextMorningReminder(end, t, end)).toBe(at('2026-11-29', 10));
  });
});

describeInZone('Europe/Helsinki')('Helsinki DST', () => {
  it('spring forward: 12 h after 20:00 EET is 09:00 EEST', () => {
    const start = Date.UTC(2026, 2, 28, 18, 0); // 2026-03-28 20:00 EET
    const end = computeAutoEnd(start);
    expect(end).toBe(Date.UTC(2026, 2, 29, 6, 0)); // 09:00 EEST
    expect(eventLocalDateWindow({ startedAt: start, endedAt: null, autoEndAt: end })).toEqual([
      '2026-03-28',
      '2026-03-30',
    ]);
  });
  it('spring forward: the reminder is 10:00 EEST (07:00Z), not 08:00Z', () => {
    const end = Date.UTC(2026, 2, 28, 22, 30); // 00:30 EET on 29 Mar
    expect(nextMorningReminder(end, '10:00', end)).toBe(Date.UTC(2026, 2, 29, 7, 0));
  });
  it('fall back: the reminder is 10:00 EET (08:00Z)', () => {
    const end = Date.UTC(2026, 9, 24, 21, 30); // 00:30 EEST on 25 Oct
    expect(nextMorningReminder(end, '10:00', end)).toBe(Date.UTC(2026, 9, 25, 8, 0));
  });
  it('fall back: an event across the repeated hour keeps its dates', () => {
    const start = Date.UTC(2026, 9, 24, 19, 0); // 22:00 EEST on 24 Oct
    const endedAt = Date.UTC(2026, 9, 25, 2, 0); // 04:00 EET on 25 Oct
    expect(eventLocalDateWindow({ startedAt: start, endedAt, autoEndAt: 0 })).toEqual([
      '2026-10-24',
      '2026-10-26',
    ]);
  });
});

describeInZone('UTC')('UTC on the DST dates', () => {
  it('nothing shifts', () => {
    const start = Date.UTC(2026, 2, 28, 18, 0);
    expect(
      eventLocalDateWindow({ startedAt: start, endedAt: null, autoEndAt: computeAutoEnd(start) }),
    ).toEqual(['2026-03-28', '2026-03-30']);
    const end = Date.UTC(2026, 2, 28, 22, 30);
    expect(nextMorningReminder(end, '10:00', end)).toBe(Date.UTC(2026, 2, 29, 10, 0));
  });
});
