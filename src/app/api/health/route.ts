export const dynamic = "force-dynamic";

// T-22 adds the database status and the age of the latest rate.
export function GET(): Response {
  return Response.json({ status: "ok" });
}
