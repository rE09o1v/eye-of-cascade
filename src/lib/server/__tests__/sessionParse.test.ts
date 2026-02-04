import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { describe, expect, it } from "vitest";

import { loadSessionTimeline } from "@/lib/server/sessionParse";

function row(obj: unknown) {
  return JSON.stringify(obj);
}

describe("loadSessionTimeline", () => {
  it("maps message rows into timeline events", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-parse-"));
    const sessionId = "s1";
    const p = path.join(dir, `${sessionId}.jsonl`);

    const lines = [
      row({ type: "message", id: "m1", message: { role: "user", content: "hello", timestamp: "2026-01-01T00:00:00.000Z" } }),
      row({ type: "message", id: "m2", message: { role: "assistant", content: "[EOC]\n\nEOC_EVENT {\"kind\":\"subagent_spawn\",\"agentId\":\"qa-engineer\",\"runId\":\"r1\",\"childSessionKey\":\"agent:qa-engineer:subagent:abc\"}", timestamp: "2026-01-01T00:00:01.000Z" } }),
      row({ type: "message", id: "m3", message: { role: "assistant", content: "[EOC]\n\nEOC_EVENT {\"kind\":\"subagent_error\",\"agentId\":\"qa-engineer\",\"error\":\"boom\"}", timestamp: "2026-01-01T00:00:02.000Z" } }),
      row({ type: "message", id: "m4", message: { role: "assistant", content: "agent:qa-engineer ok", timestamp: "2026-01-01T00:00:03.000Z" } }),
      row({ type: "message", id: "m5", message: { role: "assistant", content: "ERROR: boom2", timestamp: "2026-01-01T00:00:04.000Z" } }),
      "", // newline
    ].join("\n");

    await fs.writeFile(p, lines, "utf-8");

    const out = await loadSessionTimeline(sessionId as unknown as never, dir);

    expect(out.events).toHaveLength(5);
    expect(out.events[0].type).toBe("chat");
    expect(out.events[1].type).toBe("spawn");
    expect(out.events[1].agent).toBe("qa-engineer");
    expect(out.events[2].type).toBe("error");
    expect(out.events[3].type).toBe("chat");
    expect(out.events[4].type).toBe("error");
    expect(out.errors).toHaveLength(2);
  });
});
