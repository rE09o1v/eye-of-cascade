import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { describe, expect, it } from "vitest";

import { resolveSessionKeyBySessionId } from "@/lib/server/sessionKeyMap";

describe("resolveSessionKeyBySessionId", () => {
  it("finds sessionKey by sessionId", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-store-"));
    const p = path.join(dir, "sessions.json");
    await fs.writeFile(
      p,
      JSON.stringify({
        "agent:main:main": { sessionId: "s0" },
        "agent:main:discord:channel:123": { sessionId: "s1" },
      }),
      "utf-8"
    );

    expect(await resolveSessionKeyBySessionId("s1", p)).toBe("agent:main:discord:channel:123");
    expect(await resolveSessionKeyBySessionId("missing", p)).toBeNull();
  });
});
