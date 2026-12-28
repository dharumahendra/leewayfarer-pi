import { describe, expect, it } from "vitest";
import { CATEGORIES, parseQuickEntry } from "@/core/quick-entry";
import { LOCALES, translate } from "@/i18n";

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

  describe.each(LOCALES)("in %s", (locale) => {
    it("guesses the example on the screen", () => {
      expect(parseQuickEntry(translate(locale, "entry.placeholder"), locale)).toMatchObject([
        { category: "food", amountIdr: 20_000 },
        { category: "food", amountIdr: 35_000 },
      ]);
    });

    it("knows the names of the categories and of income", () => {
      for (const category of CATEGORIES.filter((name) => name !== "other")) {
        const name = translate(locale, `category.${category}`);
        expect(parseQuickEntry(`${name} 5k`, locale), name).toMatchObject([{ type: "expense", category }]);
      }
      expect(parseQuickEntry(`${translate(locale, "entry.income")} 5k`, locale)).toMatchObject([{ type: "income" }]);
    });
  });

  it.each([
    ["zh", "星巴克咖啡 30k", "food"],
    ["zh", "交水费 90k", "bills"],
    ["hi", "बिजली का बिल 90k", "bills"],
    ["hi", "फ़िल्म 50k", "entertainment"],
    ["es", "Médico 90k", "health"],
    ["ar", "القهوة 20k", "food"],
    ["ar", "ادوية 20k", "health"],
    ["fr", "essence 50k", "transport"],
    ["bn", "ওষুধ 50k", "health"],
    ["pt", "remédios 50k", "health"],
    ["ur", "بجلی 90k", "bills"],
    ["id", "air 90k", "bills"],
    ["en", "xyz 90k", "other"],
  ] as const)("in %s, %s is %s", (locale, text, category) => {
    expect(parseQuickEntry(text, locale)).toMatchObject([{ type: "expense", category }]);
  });

  it("falls back to English, then to the other languages", () => {
    expect(parseQuickEntry("lunch 20k, bensin 20k, cena 20k", "ar")).toMatchObject([
      { category: "food" },
      { category: "transport" },
      { category: "food" },
    ]);
    expect(parseQuickEntry("pain 20k", "fr")).toMatchObject([{ category: "food" }]);
  });

  it("splits on the word for 'and' of the user's language", () => {
    expect(parseQuickEntry("café 20k y taxi 35k", "es")).toHaveLength(2);
    expect(parseQuickEntry("कॉफ़ी 20k और बस 5k", "hi")).toMatchObject([{ category: "food" }, { category: "transport" }]);
    expect(parseQuickEntry("vitamin e 50rb", "id")).toMatchObject([{ note: "vitamin e", category: "health" }]);
  });

  it("matches category words whole and falls back to other", () => {
    expect(parseQuickEntry("hadiah 50rb")).toMatchObject([{ category: "other" }]);
    expect(parseQuickEntry("airdrop 50rb")).toMatchObject([{ category: "other" }]);
    expect(parseQuickEntry("Listrik 50rb")).toMatchObject([{ category: "bills" }]);
  });
});
