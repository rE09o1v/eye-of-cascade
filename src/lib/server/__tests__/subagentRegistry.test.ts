import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { describe, expect, it } from "vitest";

import { loadSubagentRuns } from "@/lib/server/subagentRegistry";

describe("loadSubagentRuns", () => {
  it("loads runs list", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-reg-"));
    const p = path.join(dir, "runs.json");
    await fs.writeFile(
      p,
      JSON.stringify({
        version: 2,
        runs: {
          r1: { runId: "r1", childSessionKey: "agent:qa-engineer:subagent:abc", requesterSessionKey: "agent:main:x" },
        },
      }),
      "utf-8"
    );

    const runs = await loadSubagentRuns(p);
    expect(runs).toHaveLength(1);
    expect(runs[0].runId).toBe("r1");
  });
});
