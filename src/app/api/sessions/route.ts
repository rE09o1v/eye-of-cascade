import { ok } from "@/lib/server/http";
import type { SessionSummary } from "@/lib/domain/types";

// v1: stub (Pod B will implement listSessions later)
export async function GET() {
  const items: SessionSummary[] = [];
  return ok({ items });
}
