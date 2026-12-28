// docs/08-calculation-rules.md, section 8.
import { DAY_MS } from "./dates";

export const MEMBER_DAYS = 30;
export const FREE_TRIPS = 1;

export interface MembershipRecord {
  trialStartedAt: Date | null;
  memberUntil: Date | null;
}

export interface Membership {
  status: "trial" | "active" | "expired" | "none";
  until: Date | null;
}

function trialEnd(record: MembershipRecord, trialDays: number): Date | null {
  return record.trialStartedAt && new Date(record.trialStartedAt.getTime() + trialDays * DAY_MS);
}

export function getMembership(record: MembershipRecord, now: Date, trialDays: number): Membership {
  const trialUntil = trialEnd(record, trialDays);
  if (record.memberUntil && record.memberUntil > now) return { status: "active", until: record.memberUntil };
  if (trialUntil && trialUntil > now) return { status: "trial", until: trialUntil };

  const ends = [record.memberUntil, trialUntil].filter((d) => d !== null).map((d) => d.getTime());
  if (ends.length === 0) return { status: "none", until: null };
  return { status: "expired", until: new Date(Math.max(...ends)) };
}

export function isActive({ status }: Membership): boolean {
  return status === "active" || status === "trial";
}

export function canAddTrip(membership: Membership, tripCount: number): boolean {
  return isActive(membership) || tripCount < FREE_TRIPS;
}

/** New `memberUntil` after one payment. Time left in the trial or membership is never lost. */
export function extendMembership(record: MembershipRecord, now: Date, trialDays: number): Date {
  const start = Math.max(
    now.getTime(),
    record.memberUntil?.getTime() ?? 0,
    trialEnd(record, trialDays)?.getTime() ?? 0,
  );
  return new Date(start + MEMBER_DAYS * DAY_MS);
}
