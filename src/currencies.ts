/** Every currency checked against Frankfurter. See docs/07-interfaces.md. */
export const CURRENCIES = ["JPY", "KRW", "SGD", "MYR", "THB", "HKD", "TWD", "TRY", "AUD", "SAR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];
