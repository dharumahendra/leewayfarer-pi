export type ErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "MEMBER_REQUIRED"
  | "NOT_FOUND"
  | "PAYMENT_MISMATCH"
  | "PAYMENTS_CLOSED"
  | "RATE_LIMITED"
  | "PI_UNAVAILABLE"
  | "SOURCE_UNAVAILABLE";

const STATUS: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  MEMBER_REQUIRED: 402,
  NOT_FOUND: 404,
  PAYMENT_MISMATCH: 409,
  PAYMENTS_CLOSED: 409,
  RATE_LIMITED: 429,
  PI_UNAVAILABLE: 502,
  SOURCE_UNAVAILABLE: 502,
};

/** For answers that are the same for everyone. Vercel serves them for five minutes without calling us. */
export const PUBLIC_CACHE = { "Cache-Control": "public, max-age=0, s-maxage=300" };

/** The one error shape from docs/07-interfaces.md. Screens translate from `code`. */
export function errorResponse(code: ErrorCode, message: string): Response {
  return Response.json({ error: { code, message } }, { status: STATUS[code] });
}
