import { jakartaDate } from "@/core/dates";
import { addEntries, listEntries } from "@/server/entries";
import { entryListSchema, monthSchema } from "@/server/entry-schema";
import { errorResponse } from "@/server/http";
import { withUser } from "@/server/user-routes";

export async function GET(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const asked = new URL(request.url).searchParams.get("month") ?? jakartaDate(new Date()).slice(0, 7);
    const month = monthSchema.safeParse(asked);
    if (!month.success) return errorResponse("INVALID_INPUT", "month must look like 2027-01");
    return Response.json({ month: month.data, entries: await listEntries(db, user, month.data) });
  });
}

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = entryListSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Check the entries");
    return Response.json({ entries: await addEntries(db, user, body.data.items) }, { status: 201 });
  });
}
