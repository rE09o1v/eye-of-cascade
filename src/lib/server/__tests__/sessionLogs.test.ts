import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { describe, expect, it } from "vitest";

import { listSessionSummaries } from "@/lib/server/sessionLogs";

async function touch(filePath: string, mtimeMs: number) {
  await fs.writeFile(filePath, "{}\n");
  const d = new Date(mtimeMs);
  await fs.utimes(filePath, d, d);
}

describe("listSessionSummaries", () => {
  it("returns newest jsonl sessions and excludes deleted files", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-sessions-"));

    await touch(path.join(dir, "a.jsonl"), 1000);
    await touch(path.join(dir, "b.jsonl"), 3000);
    await touch(path.join(dir, "c.jsonl.deleted.2026-01-01T00-00-00.000Z"), 4000);

    const items = await listSessionSummaries(dir, 100);
    expect(items.map((s) => String(s.sessionId))).toEqual(["b", "a"]);
  });

  it("applies limit", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-sessions-"));
    await touch(path.join(dir, "a.jsonl"), 1000);
    await touch(path.join(dir, "b.jsonl"), 2000);
    await touch(path.join(dir, "c.jsonl"), 3000);

    const items = await listSessionSummaries(dir, 2);
    expect(items).toHaveLength(2);
    expect(items.map((s) => String(s.sessionId))).toEqual(["c", "b"]);
  });
});
