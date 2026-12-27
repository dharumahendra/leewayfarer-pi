import { describe, expect, it } from "vitest";
import { parseQuickEntry } from "@/core/quick-entry";

describe("quick entry", () => {
  it("matches the documented sentences", () => {
    expect(parseQuickEntry("kopi 20rb, makan 35rb")).toMatchObject([
      { type: "expense", category: "food", amountIdr: 20_000, note: "kopi", needsReview: false },
      { type: "expense", category: "food", amountIdr: 35_000, note: "makan", needsReview: false },
    ]);
    expect(parseQuickEntry("bensin 50k dan parkir 5000")).toMatchObject([
      { category: "transport", amountIdr: 50_000 },
      { category: "transport", amountIdr: 5_000, needsReview: false },
    ]);
    expect(parseQuickEntry("gaji 1,5jt")).toMatchObject([{ type: "income", amountIdr: 1_500_000 }]);
  });

  it.each([
    ["20rb", 20_000],
    ["20 ribu", 20_000],
    ["20k", 20_000],
    ["1,5jt", 1_500_000],
    ["1.5 juta", 1_500_000],
    ["35.000", 35_000],
    ["35000", 35_000],
    ["Rp35.000", 35_000],
    ["Rp 35.000,00", 35_000],
    ["1.500.000", 1_500_000],
    ["1,500,000", 1_500_000],
    ["1.500rb", 1_500_000],
    ["1.250jt", 1_250_000],
    ["1.000.000.000", 1_000_000_000],
  ])("reads %s", (text, amountIdr) => {
    expect(parseQuickEntry(text)).toMatchObject([{ ok: true, amountIdr, note: "", needsReview: false }]);
  });

  it.each(["gaji 5jt", "+5jt", "salary 5jt", "terima 5jt"])("reads %s as income", (text) => {
    expect(parseQuickEntry(text)).toMatchObject([{ type: "income", amountIdr: 5_000_000 }]);
  });

  it("assumes thousands for small bare numbers and marks them", () => {
    expect(parseQuickEntry("kopi 20")).toMatchObject([{ amountIdr: 20_000, needsReview: true }]);
    expect(parseQuickEntry("20 kopi")).toMatchObject([{ amountIdr: 20_000, note: "kopi", needsReview: true }]);
  });

  it("prefers the number that carries a unit", () => {
    expect(parseQuickEntry("2 kopi 20rb")).toMatchObject([{ amountIdr: 20_000, note: "2 kopi", needsReview: false }]);
  });

  it("keeps the readable parts when one has no amount", () => {
    expect(parseQuickEntry("kopi, makan 35rb")).toMatchObject([
      { ok: false, text: "kopi", reason: "missing_amount" },
      { ok: true, amountIdr: 35_000 },
    ]);
    expect(parseQuickEntry("kopi 0")).toMatchObject([{ ok: false, reason: "missing_amount" }]);
  });

  it("rejects amounts above the limit", () => {
    expect(parseQuickEntry("rumah 1.001jt; tanah 1000000001")).toMatchObject([
      { ok: true, amountIdr: 1_001_000 },
      { ok: false, reason: "too_large" },
    ]);
  });

  it("splits on semicolons and new lines, and ignores blanks", () => {
    expect(parseQuickEntry("kopi 20rb; teh 5rb\nobat 30rb,\n\n")).toHaveLength(3);
    expect(parseQuickEntry("   ")).toEqual([]);
  });

  it("reads the digits and commas of every keyboard we support", () => {
    const amounts = (text: string) => parseQuickEntry(text).map((entry) => entry.ok && [entry.note, entry.amountIdr]);
    expect(amounts("قهوة ٢٠٠٠٠، غداء ٣٥٠٠٠")).toEqual([["قهوة", 20_000], ["غداء", 35_000]]);
    expect(amounts("چائے ۲۰k؛ کھانا ۳۵k")).toEqual([["چائے", 20_000], ["کھانا", 35_000]]);
    expect(amounts("咖啡２０k，午饭35k、水5k")).toEqual([["咖啡", 20_000], ["午饭", 35_000], ["水", 5_000]]);
    expect(amounts("चाय २०k, কফি ৩৫k")).toEqual([["चाय", 20_000], ["কফি", 35_000]]);
  });

  it("matches category words whole and falls back to other", () => {
    expect(parseQuickEntry("hadiah 50rb")).toMatchObject([{ category: "other" }]);
    expect(parseQuickEntry("airdrop 50rb")).toMatchObject([{ category: "other" }]);
    expect(parseQuickEntry("Listrik 50rb")).toMatchObject([{ category: "bills" }]);
  });
});
