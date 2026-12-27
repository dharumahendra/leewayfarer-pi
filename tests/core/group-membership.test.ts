import { describe, expect, it } from "vitest";
import { expectedPercent, groupPercent, isBehind } from "@/core/group";
import { canAddTrip, extendMembership, getMembership } from "@/core/membership";

describe("group progress", () => {
  const member = { startPercent: 20, joinedDate: "2027-01-01", departDate: "2027-04-11", today: "2027-02-20" };

  it("expects steady progress from the day of joining", () => {
    expect(expectedPercent(member)).toBe(60); // 50 of 100 days
  });

  it("is behind only past the 10 point margin", () => {
    expect(isBehind({ ...member, percent: 50 })).toBe(false);
    expect(isBehind({ ...member, percent: 49 })).toBe(true);
  });

  it("handles joining on the departure day", () => {
    expect(expectedPercent({ ...member, joinedDate: "2027-04-11", today: "2027-04-11" })).toBe(100);
  });

  it("averages members, rounded down", () => {
    expect(groupPercent([45, 38, 19])).toBe(34);
    expect(groupPercent([])).toBe(0);
  });
});

describe("membership", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const none = { trialStartedAt: null, memberUntil: null };

  it("reports each status", () => {
    expect(getMembership(none, now, 7)).toEqual({ status: "none", until: null });
    expect(getMembership({ ...none, trialStartedAt: day("2027-01-05") }, now, 7)).toEqual({
      status: "trial",
      until: day("2027-01-12"),
    });
    expect(getMembership({ ...none, trialStartedAt: day("2027-01-01") }, now, 7)).toEqual({
      status: "expired",
      until: day("2027-01-08"),
    });
    expect(getMembership({ ...none, memberUntil: day("2027-02-01") }, now, 7)).toEqual({
      status: "active",
      until: day("2027-02-01"),
    });
  });

  it("allows one trip for free, and more in the trial or membership", () => {
    const allowed = (status: "none" | "expired" | "trial" | "active") =>
      [0, 1, 5].map((count) => canAddTrip({ status, until: null }, count));
    expect(allowed("none")).toEqual([true, false, false]);
    expect(allowed("expired")).toEqual([true, false, false]);
    expect(allowed("trial")).toEqual([true, true, true]);
    expect(allowed("active")).toEqual([true, true, true]);
  });

  it("adds 30 days from today, the old end date, or the end of the trial", () => {
    expect(extendMembership(none, now, 7)).toEqual(day("2027-02-09"));
    expect(extendMembership({ ...none, memberUntil: day("2026-12-01") }, now, 7)).toEqual(day("2027-02-09"));
    expect(extendMembership({ ...none, memberUntil: day("2027-01-20") }, now, 7)).toEqual(day("2027-02-19"));
    expect(extendMembership({ ...none, trialStartedAt: day("2027-01-08") }, now, 7)).toEqual(day("2027-02-14"));
  });
});
