import { fail, ok } from "@/lib/server/http";
import { listSessionSummaries } from "@/lib/server/sessionLogs";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limitRaw = url.searchParams.get("limit");
    const limit = limitRaw ? Math.min(Math.max(Number(limitRaw) || 100, 1), 200) : 100;
    
    // PROJECT FILTERING: actually use the projectId (root path) from query
    const projectId = url.searchParams.get("projectId") || undefined;

    const items = await listSessionSummaries(undefined, limit, projectId);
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
