import { z } from "zod";
import { errorResponse } from "@/server/http";
import { fetchPiUser, PiUnavailableError } from "@/server/pi";

const bodySchema = z.object({ accessToken: z.string().min(1).max(4_096) });

// T-10 proves the Pi identity check. T-30 adds the account, `session`, and `membership`.
export async function POST(request: Request): Promise<Response> {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return errorResponse("INVALID_INPUT", "accessToken is required");

  try {
    const user = await fetchPiUser(body.data.accessToken);
    if (!user) return errorResponse("UNAUTHORIZED", "Pi rejected this access token");
    return Response.json({ user: { username: user.username } });
  } catch (error) {
    if (!(error instanceof PiUnavailableError)) throw error;
    return errorResponse("PI_UNAVAILABLE", "Pi did not answer. Try again.");
  }
}
