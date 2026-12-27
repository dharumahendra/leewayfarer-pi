export type ErrorCode = "INVALID_INPUT" | "UNAUTHORIZED" | "NOT_FOUND" | "PAYMENT_MISMATCH" | "PI_UNAVAILABLE";

const STATUS: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  PAYMENT_MISMATCH: 409,
  PI_UNAVAILABLE: 502,
};

/** The one error shape from docs/07-interfaces.md. Screens translate from `code`. */
export function errorResponse(code: ErrorCode, message: string): Response {
  return Response.json({ error: { code, message } }, { status: STATUS[code] });
}
