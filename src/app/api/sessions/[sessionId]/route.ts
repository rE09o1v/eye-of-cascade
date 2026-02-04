import { ok } from "@/lib/server/http";
import type { CodeChangeSummary, ErrorDetail, TimelineEvent } from "@/lib/domain/types";

type Params = { sessionId: string };

// v1: stub (Pod B will implement loadSession + git latest commit files later)
export async function GET(_req: Request, ctx: { params: Promise<Params> }) {
  const { sessionId } = await ctx.params;

  const events: TimelineEvent[] = [];
  const errors: ErrorDetail[] = [];
  const codeChange: CodeChangeSummary | null = null;

  return ok({ sessionId, events, errors, codeChange });
}
