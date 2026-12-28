/** Calendar date as `YYYY-MM-DD`, in Jakarta time. */
export type IsoDate = string;

/** Calendar month as `YYYY-MM`, in Jakarta time. */
export type IsoMonth = string;

export const DAY_MS = 86_400_000;
const JAKARTA_OFFSET_MS = 7 * 3_600_000; // UTC+7, no daylight saving

function toUtcMs(date: IsoDate): number {
  const ms = Date.parse(`${date}T00:00:00Z`);
  // Date.parse rolls some impossible dates over (2027-02-30), so compare the round trip.
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== date) {
    throw new RangeError(`Invalid date: ${date}`);
  }
  return ms;
}

export function jakartaDate(now: Date): IsoDate {
  return new Date(now.getTime() + JAKARTA_OFFSET_MS).toISOString().slice(0, 10);
}

export const jakartaMonth = (now: Date): IsoMonth => jakartaDate(now).slice(0, 7);

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return (toUtcMs(to) - toUtcMs(from)) / DAY_MS;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtcMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function addMonths(month: IsoMonth, months: number): IsoMonth {
  const d = new Date(toUtcMs(`${month}-01`));
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)).toISOString().slice(0, 7);
}

export function dayOfMonth(date: IsoDate): number {
  return new Date(toUtcMs(date)).getUTCDate();
}

export function daysInMonth(date: IsoDate): number {
  const d = new Date(toUtcMs(date));
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}
