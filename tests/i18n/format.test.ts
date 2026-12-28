import { describe, expect, it } from "vitest";
import { CITIES } from "@/cities";
import { CURRENCIES } from "@/currencies";
import { LOCALES } from "@/i18n";
import { formatDate, formatDays, formatIdr, formatMonth, formatNumber, formatPeriod, formatUnit, parseAmount, parseDecimal } from "@/i18n/format";

describe("format", () => {
  it("writes rupiah the way each language separates thousands", () => {
    expect(formatIdr("id", 10_000_000)).toBe("Rp10.000.000");
    expect(formatIdr("en", 10_000_000)).toBe("Rp10,000,000");
    expect(formatIdr("id", 113.76, 2)).toBe("Rp113,76");
  });

  it("writes dates without shifting the day", () => {
    expect(formatDate("id", "2027-06-05")).toBe("5 Jun 2027");
    expect(formatDate("en", "2026-12-27", false)).toBe("27 Dec");
  });

  it("uses the plural of each language and always the digits 0-9", () => {
    expect(formatDays("en", 1)).toBe("1 day");
    expect(formatDays("id", 135)).toBe("135 hari");
    for (const locale of LOCALES) {
      expect(formatDays(locale, 135), locale).toContain("135");
      expect(parseAmount(formatNumber(locale, 15_409_000)), locale).toBe(15_409_000);
    }
  });

  it("writes a month", () => {
    expect(formatMonth("id", "2027-01")).toBe("Januari 2027");
    for (const locale of LOCALES) expect(formatMonth(locale, "2027-01"), locale).toContain("2027");
  });

  it("writes the period of the data", () => {
    expect(formatPeriod("en", "2025")).toBe("2025");
    expect(formatPeriod("id", "2026-07/2026-09")).toBe("Jul 2026 – Sep 2026");
  });

  it("names one unit of a currency", () => {
    expect(formatUnit("JPY")).toBe("¥1");
    expect(formatUnit("SGD")).toBe("SGD 1");
  });
});

describe("parseAmount", () => {
  it.each([
    ["2.000.000", 2_000_000],
    ["Rp2,000,000", 2_000_000],
    ["", 0],
    ["abc", 0],
    ["-5000", 5_000],
    ["1234567890123456", 123_456_789_012],
  ])("reads %j as %d", (text, value) => expect(parseAmount(text)).toBe(value));
});

describe("parseDecimal", () => {
  it.each([
    ["500", 500],
    ["12.5", 12.5],
    ["१२,५", 12.5],
    ["12,5", 12.5],
    ["0.0000001", 0.0000001],
    ["1.000.000", 1_000_000],
    ["1,234.5", 1_234.5],
    ["1.234,5", 1_234.5],
    ["12.", 12],
    [".5", 0.5],
    ["", 0],
    [",", 0],
  ])("reads %j as %d", (text, value) => expect(parseDecimal(text)).toBe(value));
});

it("has a rate for the currency of every city", () => {
  for (const city of CITIES) expect(CURRENCIES, city.id).toContain(city.currency);
});
