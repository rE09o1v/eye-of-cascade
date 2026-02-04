import fs from "node:fs/promises";
import path from "node:path";

import type { SessionId, SessionSummary } from "@/lib/domain/types";

export const DEFAULT_OPENCLAW_SESSIONS_DIR = "/home/daiki/.openclaw/agents/main/sessions";

function toSessionId(id: string): SessionId {
  return id as unknown as SessionId;
}

function isActiveSessionJsonl(name: string): boolean {
  // We only list active sessions, not the archived/deleted ones.
  // Examples to exclude:
  // - *.jsonl.deleted.2026-...
  // - *.jsonl.deleted.*
  return name.endsWith(".jsonl") && !name.includes(".jsonl.deleted.");
}

export async function listSessionSummaries(
  sessionsDir: string = DEFAULT_OPENCLAW_SESSIONS_DIR,
  limit: number = 100
): Promise<SessionSummary[]> {
  const entries = await fs.readdir(sessionsDir, { withFileTypes: true });

  const files = entries
    .filter((e) => e.isFile() && isActiveSessionJsonl(e.name))
    .map((e) => e.name);

  const stats = await Promise.all(
    files.map(async (name) => {
      const p = path.join(sessionsDir, name);
      const s = await fs.stat(p);
      return { name, mtimeMs: s.mtimeMs };
    })
  );

  stats.sort((a, b) => b.mtimeMs - a.mtimeMs);

  return stats.slice(0, limit).map(({ name }) => {
    const sessionId = name.replace(/\.jsonl$/, "");
    return {
      sessionId: toSessionId(sessionId),
      // startedAt/endedAt/title can be extracted later by parsing JSONL
    };
  });
}
