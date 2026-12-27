// Checks data/cities.json against docs/08-calculation-rules.md, section 10.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import raw from "../../data/cities.json";
import { roundUpTo } from "@/core/rounding";
import en from "@/i18n/en.json";
import { LOCALES } from "@/i18n";
import id from "@/i18n/id.json";

const isoDate = z.iso.date();
const link = z.url({ protocol: /^https$/ });

const citySchema = z.strictObject({
  id: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
  name: z.record(z.enum(LOCALES), z.string().min(1)),
  currency: z.string().regex(/^[A-Z]{3}$/),
  dailyCost: z.strictObject({
    hemat: z.number().int().positive().nullable(),
    sedang: z.number().int().positive(),
  }),
  flightIdrEstimate: z.number().int().positive().nullable(),
  scope: z.enum(["city", "country"]),
  period: z.string().regex(/^\d{4}(-\d{2}\/\d{4}-\d{2})?$/),
  notes: z.array(z.string()),
  sources: z
    .array(
      z.strictObject({
        label: z.string().min(1),
        url: link,
        readOn: isoDate,
        licence: z.strictObject({ label: z.string().min(1), url: link }),
      }),
    )
    .min(1),
});

const cities = z.array(citySchema).parse(raw);

describe("city list", () => {
  it("has at least five cities with unique ids", () => {
    expect(cities.length).toBeGreaterThanOrEqual(5);
    expect(new Set(cities.map((city) => city.id)).size).toBe(cities.length);
  });

  it("keeps hemat below sedang", () => {
    for (const { id: cityId, dailyCost } of cities) {
      if (dailyCost.hemat !== null) expect(dailyCost.hemat, cityId).toBeLessThan(dailyCost.sedang);
    }
  });

  it("says so when the figure is a national average", () => {
    for (const city of cities) {
      expect(city.notes.includes("nationalAverage"), city.id).toBe(city.scope === "country");
    }
  });

  it("has text in both languages for every note", () => {
    for (const note of new Set(cities.flatMap((city) => city.notes))) {
      expect(id, note).toHaveProperty([`city.note.${note}`]);
      expect(en, note).toHaveProperty([`city.note.${note}`]);
    }
  });
});

// Published figures, copied from the sources. Keep in step with docs/08, section 10.
const tokyo = { nights: 5.13201876, lodging: 0.793471151 * 72407.34934, food: 0.905386277 * 36972.6728, transport: 0.790696817 * 5928.477166, total: 157824.4404 };
const osaka = { nights: 3.462475034, lodging: 0.715332982 * 37552.84526, food: 0.879526431 * 24642.58515, transport: 0.637784704 * 3012.966973, total: 89292.86133 };
const singapore = { visitorDays: 58.879994, lodging: 5414, food: 4912, shopping: 5208 };
const taiwan = { twdPerUsd: 31.166, lodging: 79.41, food: 41.6, transport: 18.34, total: 190.2 };

const expected: Record<string, { hemat: number | null; sedang: number }> = {
  tokyo: {
    hemat: roundUpTo((tokyo.lodging + tokyo.food + tokyo.transport) / tokyo.nights, 100),
    sedang: roundUpTo(tokyo.total / tokyo.nights, 100),
  },
  osaka: {
    hemat: roundUpTo((osaka.lodging + osaka.food + osaka.transport) / osaka.nights, 100),
    sedang: roundUpTo(osaka.total / osaka.nights, 100),
  },
  singapore: {
    hemat: roundUpTo((singapore.lodging + singapore.food) / singapore.visitorDays, 1),
    sedang: roundUpTo((singapore.lodging + singapore.food + singapore.shopping) / singapore.visitorDays, 1),
  },
  "hong-kong": { hemat: null, sedang: roundUpTo(5503 / 3.1, 10) },
  taipei: {
    hemat: roundUpTo((taiwan.lodging + taiwan.food + taiwan.transport) * taiwan.twdPerUsd, 10),
    sedang: roundUpTo(taiwan.total * taiwan.twdPerUsd, 10),
  },
  sydney: { hemat: null, sedang: roundUpTo(13536.891276 / 86.618382867, 1) },
};

describe("daily cost", () => {
  it.each(cities.map((city) => [city.id, city.dailyCost] as const))("%s follows from its source", (cityId, dailyCost) => {
    expect(dailyCost).toEqual(expected[cityId]);
  });
});
