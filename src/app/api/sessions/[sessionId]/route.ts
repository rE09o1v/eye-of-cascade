import { fail, ok } from "@/lib/server/http";
import type { SessionId } from "@/lib/domain/types";
import { loadSessionTimeline } from "@/lib/server/sessionParse";

type Params = { sessionId: string };

export async function GET(_req: Request, ctx: { params: Promise<Params> }) {
  try {
    const { sessionId } = await ctx.params;

    if (!sessionId || sessionId === "undefined") {
      return fail({ code: "BAD_REQUEST", message: "Invalid sessionId" }, 400);
    }

    const data = await loadSessionTimeline(sessionId as unknown as SessionId);
    return ok({ sessionId, ...data });
  } catch (e) {
    return fail(
      {
        code: "IO_ERROR",
        message: "Failed to load session",
        details: String(e),
      },
      500
    );
  }
}
