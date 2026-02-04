import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { describe, expect, it } from "vitest";

import { scanProjects } from "@/lib/server/projectScan";

async function mkRepo(root: string, name: string) {
  const dir = path.join(root, name);
  await fs.mkdir(path.join(dir, ".git"), { recursive: true });
  return dir;
}

describe("scanProjects", () => {
  it("finds repos that contain .git directory", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "eoc-scan-"));
    await mkRepo(tmp, "repo-a");
    await fs.mkdir(path.join(tmp, "not-a-repo"));

    const projects = await scanProjects(tmp);

    expect(projects.map((p) => p.name).sort()).toEqual(["repo-a"]);
  });
});
