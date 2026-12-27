// Absorbs binary floating point noise, so 10_000_000.000000002 is not pushed up a whole step.
const NOISE = 1e-6;

export function roundUpTo(value: number, step: number): number {
  return Math.ceil(value / step - NOISE) * step;
}

export function roundDownTo(value: number, step: number): number {
  return Math.floor(value / step + NOISE) * step;
}
