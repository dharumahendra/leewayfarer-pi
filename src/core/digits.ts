// The zero of each digit set that a phone keyboard in one of our languages can produce:
// Arabic, Urdu, Hindi, Bengali, and full-width Chinese. The other nine follow it.
const ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0xff10];

/** Turns ٢٠ and २० into 20, so every keyboard can type an amount. */
export function toLatinDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    const zero = ZEROS.find((start) => code >= start && code < start + 10);
    return zero === undefined ? digit : String(code - zero);
  });
}
