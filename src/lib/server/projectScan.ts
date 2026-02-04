import path from "node:path";
import fs from "node:fs/promises";
import type { Project, ProjectId } from "@/lib/domain/types";

// NOTE: v1 placeholder implementation.
// TODO: implement bounded deep scan + caching per spec.

function toProjectId(p: string): ProjectId {
  return p as unknown as ProjectId;
}

export async function scanProjects(rootPath: string): Promise<Project[]> {
  // Minimal: treat direct children with .git as repos.
  // Later: deep scan (including work/) with bounds.
  const entries = await fs.readdir(rootPath, { withFileTypes: true });
  const projects: Project[] = [];

  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const candidate = path.join(rootPath, e.name);
    try {
      const stat = await fs.stat(path.join(candidate, ".git"));
      if (stat.isDirectory()) {
        projects.push({
          projectId: toProjectId(candidate),
          name: e.name,
          rootPath: candidate,
          hasGit: true,
        });
      }
    } catch {
      // ignore
    }
  }

  return projects;
}
