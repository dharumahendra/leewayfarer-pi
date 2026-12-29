import { createHash, timingSafeEqual } from "node:crypto";
import { runDaily } from "@/server/daily";
import { getDb } from "@/server/db";
import { errorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Vercel Cron sends CRON_SECRET. Without that variable nobody gets in. */
function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) return errorResponse("UNAUTHORIZED", "Only the scheduler may start this");
  const report = await runDaily(getDb());
  // 500 makes a failed run visible in the Vercel cron log.
  return Response.json(report, { status: report.status === "failed" ? 500 : 200 });
}
