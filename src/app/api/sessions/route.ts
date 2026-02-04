import { fail, ok } from "@/lib/server/http";
import { listSessionSummaries } from "@/lib/server/sessionLogs";

// NOTE: v1 ignores projectId filtering (will be implemented after we can map session→cwd→repo).
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limitRaw = url.searchParams.get("limit");
    const limit = limitRaw ? Math.min(Math.max(Number(limitRaw) || 100, 1), 200) : 100;

    const items = await listSessionSummaries(undefined, limit);
    return ok({ items });
  } catch (e) {
    return fail(
      {
        code: "IO_ERROR",
        message: "Failed to list sessions",
        details: String(e),
      },
      500
    );
  }
}
