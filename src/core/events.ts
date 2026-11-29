// Event lifecycle rules (SPEC §3.2, §3.5, §4.7).
import { addDays, type LocalDate, localDateTimeToEpoch, toLocalDate } from './dates';

const MS_PER_HOUR = 3_600_000;
export const DEFAULT_AUTO_END_HOURS = 12;
export const DEFAULT_REMINDER_TIME = '10:00';
export const REMINDER_MIN_LEAD_MS = 2 * MS_PER_HOUR;

/** The time fields every event rule needs. Epoch ms (UTC). */
export type EventTimes = {
  startedAt: number;
  endedAt: number | null; // null = active (unless past autoEndAt)
  autoEndAt: number;
};

/** start + hours, in real elapsed time (12 h is 12 h even across a DST change). */
export function computeAutoEnd(startedAt: number, hours: number = DEFAULT_AUTO_END_HOURS): number {
  return startedAt + hours * MS_PER_HOUR;
}

/** Still marked active, but its auto-end time has passed. */
export function isExpired(event: EventTimes, now: number): boolean {
  return event.endedAt === null && now >= event.autoEndAt;
}

/**
 * When the event ended, as of `now`: the stored end, or `autoEndAt` if it auto-ended
 * (SPEC §3.5: the auto-end time, not the time the app was opened), or null if still active.
 */
export function effectiveEndedAt(event: EventTimes, now: number): number | null {
  if (event.endedAt !== null) return event.endedAt;
  return now >= event.autoEndAt ? event.autoEndAt : null;
}

/**
 * Local-date window for matching connections to the event (SPEC §4.7 rule 3):
 * [start date, end date + 1 day]. A still-active event uses its `autoEndAt`, the latest
 * it can end. Dates are in the device zone, or `tz` if given.
 */
export function eventLocalDateWindow(event: EventTimes, tz?: string): [LocalDate, LocalDate] {
  const end = event.endedAt ?? event.autoEndAt;
  return [toLocalDate(event.startedAt, tz), addDays(toLocalDate(end, tz), 1)];
}

const HH_MM = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/**
 * The morning-after reminder time (SPEC §3.5): the first `time` (local 'HH:MM') after
 * `endedAt`. Returns null if that is less than 2 h after `now`, including in the past.
 * An invalid `time` falls back to 10:00, so a bad setting never silently drops reminders.
 */
export function nextMorningReminder(endedAt: number, time: string, now: number): number | null {
  const m = HH_MM.exec(time) ?? HH_MM.exec(DEFAULT_REMINDER_TIME)!;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  let date = toLocalDate(endedAt);
  let at = localDateTimeToEpoch(date, hours, minutes);
  if (at <= endedAt) {
    date = addDays(date, 1);
    at = localDateTimeToEpoch(date, hours, minutes);
  }
  return at - now < REMINDER_MIN_LEAD_MS ? null : at;
}
