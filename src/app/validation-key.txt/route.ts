// Read at request time, so the key lives in the environment and never in the repo or the build.
export const dynamic = "force-dynamic";

export function GET(): Response {
  const key = process.env.PI_VALIDATION_KEY;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
