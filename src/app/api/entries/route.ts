import { jakartaMonth } from "@/core/dates";
import { addEntries, listEntries } from "@/server/entries";
import { entryListSchema, monthSchema } from "@/server/entry-schema";
import { errorResponse } from "@/server/http";
import { listRecurring } from "@/server/recurring";
import { withUser } from "@/server/user-routes";

export async function GET(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const asked = new URL(request.url).searchParams.get("month") ?? jakartaMonth(new Date());
    const month = monthSchema.safeParse(asked);
    if (!month.success) return errorResponse("INVALID_INPUT", "month must look like 2027-01");
    const [entries, recurring] = await Promise.all([
      listEntries(db, user, month.data),
      listRecurring(db, user, month.data),
    ]);
    return Response.json({ month: month.data, entries, recurring });
  });
}

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = entryListSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Check the entries");
    return Response.json({ entries: await addEntries(db, user, body.data.items) }, { status: 201 });
  });
}
