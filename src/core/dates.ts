// Local dates are 'YYYY-MM-DD' strings (SPEC §5.3). Calendar maths runs in UTC on purpose,
// so DST never shifts a date. Conversions from epoch ms use the device time zone
// (or an explicit IANA zone).

export type LocalDate = string; // 'YYYY-MM-DD'

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

function format(y: number, m: number, d: number): LocalDate {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

/** Returns 'YYYY-MM-DD' if y-m-d is a real calendar date, else null. */
function validDate(y: number, m: number, d: number): LocalDate | null {
  if (!Number.isInteger(y) || y < 1900 || y > 2999 || m < 1 || m > 12 || d < 1) return null;
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCMonth() === m - 1 ? format(y, m, d) : null;
}

/** The local calendar date of an instant, in the device zone or in `tz` (IANA name). */
export function toLocalDate(epochMs: number, tz?: string): LocalDate {
  if (tz === undefined) {
    const d = new Date(epochMs);
    return format(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(epochMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return format(get('year'), get('month'), get('day'));
}

function parseLocalDate(date: LocalDate): [number, number, number] {
  const m = ISO_DATE.exec(date);
  if (!m || validDate(Number(m[1]), Number(m[2]), Number(m[3])) === null) {
    throw new RangeError(`Not a local date: ${date}`);
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Calendar arithmetic: addDays('2026-02-28', 1) → '2026-03-01'. Throws on a malformed date. */
export function addDays(date: LocalDate, n: number): LocalDate {
  const [y, m, d] = parseLocalDate(date);
  const t = new Date(Date.UTC(y, m - 1, d) + n * MS_PER_DAY);
  return format(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Whole days from a to b (b − a). daysBetween('2026-11-25', '2026-11-27') → 2. */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  const [ay, am, ad] = parseLocalDate(a);
  const [by, bm, bd] = parseLocalDate(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / MS_PER_DAY);
}

/** Epoch ms of a local wall-clock time on a local date, in the device zone. */
export function localDateTimeToEpoch(date: LocalDate, hours: number, minutes: number): number {
  const [y, m, d] = parseLocalDate(date);
  return new Date(y, m - 1, d, hours, minutes, 0, 0).getTime();
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

/** "Nov", "Nov.", "nov", "November" → 11. "Sept" → 9. Anything else → null. */
function monthFromName(name: string): number | null {
  const n = name.toLowerCase().replace(/\.$/, '');
  if (n.length < 3) return null;
  const i = MONTHS.findIndex((full) => full.startsWith(n));
  return i === -1 ? null : i + 1;
}

const SLASH_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const DAY_MONTH_YEAR = /^(\d{1,2})[\s-]+([A-Za-z]+\.?)[\s-]+(\d{4})$/;
const MONTH_DAY_YEAR = /^([A-Za-z]+\.?)\s+(\d{1,2}),?\s+(\d{4})$/;
const ISO_PREFIX = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/;

/**
 * Parses LinkedIn's "Connected On" (SPEC §4.5, V3) into a local date, or null.
 * Accepts `25 Nov 2026`, `Nov 25, 2026`, `11/25/2026` (or day-first `25/11/2026` when
 * `dayFirst`), and ISO `2026-11-25` (a time part is ignored).
 */
export function parseConnectedOn(raw: string, dayFirst = false): LocalDate | null {
  const s = raw.trim();
  let m = ISO_PREFIX.exec(s);
  if (m) return validDate(Number(m[1]), Number(m[2]), Number(m[3]));
  m = SLASH_DATE.exec(s);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    return dayFirst ? validDate(Number(m[3]), b, a) : validDate(Number(m[3]), a, b);
  }
  m = DAY_MONTH_YEAR.exec(s);
  if (m) {
    const month = monthFromName(m[2]!);
    return month === null ? null : validDate(Number(m[3]), month, Number(m[1]));
  }
  m = MONTH_DAY_YEAR.exec(s);
  if (m) {
    const month = monthFromName(m[1]!);
    return month === null ? null : validDate(Number(m[3]), month, Number(m[2]));
  }
  return null;
}

/** Per-file rule (SPEC §4.5): day-first if any slash date has a first number above 12. */
export function detectDayFirst(rawDates: readonly string[]): boolean {
  return rawDates.some((raw) => {
    const m = SLASH_DATE.exec(raw.trim());
    return m !== null && Number(m[1]) > 12;
  });
}
