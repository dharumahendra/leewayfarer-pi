import { describe, expect, it } from "vitest";
import { LOCALES, pickLocale, translate, type MessageKey } from "@/i18n";
import id from "@/i18n/id.json";

const keys = (Object.keys(id) as MessageKey[]).filter((key) => !key.startsWith("testPayment."));
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe.each(LOCALES)("messages in %s", (locale) => {
  it("keep every placeholder of the Indonesian text", () => {
    for (const key of keys) {
      const text = translate(locale, key);
      expect(text.trim(), key).not.toBe("");
      expect(placeholders(text), key).toEqual(placeholders(id[key]));
    }
  });
});

it("isolates values in right-to-left text only", () => {
  expect(translate("ar", "plan.departLabel", { date: "5 Jun" })).toContain("\u20685 Jun\u2069");
  expect(translate("en", "plan.departLabel", { date: "5 Jun" })).toBe("Leaving 5 Jun");
});

it.each([
  [["id-ID", "en-US"], "id"],
  [["zh-CN"], "zh"],
  [["de-DE", "pt-BR"], "pt"],
  [["ja-JP"], "en"],
  [[], "en"],
])("picks a language for %j", (languages, expected) => expect(pickLocale(languages)).toBe(expected));
