// docs/08-calculation-rules.md, section 7. Works in percentages only, never rupiah.
import { daysBetween, type IsoDate } from "./dates";

const BEHIND_MARGIN = 10;

export interface MemberProgress {
  percent: number;
  startPercent: number;
  joinedDate: IsoDate;
  departDate: IsoDate;
  today: IsoDate;
}

export function expectedPercent(m: Omit<MemberProgress, "percent">): number {
  const totalDays = daysBetween(m.joinedDate, m.departDate);
  if (totalDays <= 0) return 100;
  const elapsed = Math.min(totalDays, Math.max(0, daysBetween(m.joinedDate, m.today)));
  return m.startPercent + ((100 - m.startPercent) * elapsed) / totalDays;
}

export function isBehind(m: MemberProgress): boolean {
  return m.percent < expectedPercent(m) - BEHIND_MARGIN;
}

export function groupPercent(percents: readonly number[]): number {
  if (percents.length === 0) return 0;
  return Math.floor(percents.reduce((sum, p) => sum + p, 0) / percents.length);
}
