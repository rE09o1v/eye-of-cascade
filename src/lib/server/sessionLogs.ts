import fs from "node:fs/promises";
import path from "node:path";

import type { SessionId, SessionSummary } from "@/lib/domain/types";

export const DEFAULT_OPENCLAW_SESSIONS_DIR = "/home/daiki/.openclaw/agents/main/sessions";

function toSessionId(id: string): SessionId {
  return id as unknown as SessionId;
}

function isActiveSessionJsonl(name: string): boolean {
  return name.endsWith(".jsonl") && !name.includes(".jsonl.deleted.");
}

async function getSessionMetadata(sessionsDir: string, filename: string): Promise<{ cwd?: string; startedAt?: string; title?: string } | null> {
  const p = path.join(sessionsDir, filename);
  try {
    const handle = await fs.open(p, "r");
    const buffer = Buffer.alloc(8192); // Read a bit more to find first user message
    const { bytesRead } = await handle.read(buffer, 0, 8192, 0);
    await handle.close();

    const chunk = buffer.toString("utf8", 0, bytesRead);
    const lines = chunk.split("\n").filter(Boolean);
    if (lines.length === 0) return null;

    let cwd: string | undefined;
    let startedAt: string | undefined;
    let title: string | undefined;

    // First line is usually the session info
    try {
      const firstData = JSON.parse(lines[0]);
      cwd = firstData.cwd;
      startedAt = firstData.timestamp;
    } catch {}

    // Try to find the first user message to use as a title
    for (const line of lines) {
      try {
        const data = JSON.parse(line);
        if (data.type === "message" && data.message?.role === "user") {
          const content = data.message.content;
          const text = Array.isArray(content) 
            ? content.find(c => c.type === "text")?.text 
            : (typeof content === "string" ? content : "");
          
          if (text) {
            title = text.slice(0, 50).trim();
            if (text.length > 50) title += "...";
            break;
          }
        }
      } catch {}
    }

    return { cwd, startedAt, title };
  } catch {
    return null;
  }
}

export async function listSessionSummaries(
  sessionsDir: string = DEFAULT_OPENCLAW_SESSIONS_DIR,
  limit: number = 100,
  projectId?: string // This is the normalized project root path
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

  const results: SessionSummary[] = [];
  const normalizedProjectRoot = projectId ? path.normalize(projectId).toLowerCase() : null;

  for (const item of stats) {
    if (results.length >= limit) break;

    const meta = await getSessionMetadata(sessionsDir, item.name);
    if (!meta) continue;

    const sessionId = item.name.replace(/\.jsonl$/, "");

    // STRICTER FILTERING: Match by CWD or explicit project path in first line
    if (normalizedProjectRoot) {
      if (!meta.cwd) continue;
      const normalizedCwd = path.normalize(meta.cwd).toLowerCase();
      
      // Only match if the session actually started IN the project or a subfolder
      if (!normalizedCwd.startsWith(normalizedProjectRoot)) continue;
    }

    results.push({
      sessionId: toSessionId(sessionId),
      projectId: meta.cwd as any,
      startedAt: meta.startedAt,
      title: meta.title,
    });
  }

  return results;
}
