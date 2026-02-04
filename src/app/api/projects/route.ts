import { fail, ok } from "@/lib/server/http";
import { scanProjects } from "@/lib/server/projectScan";

// NOTE:
// - Windows path is assumed to be mounted as /mnt/c/projects in WSL runtime.
// - This can be moved to env later.
const DEFAULT_ROOT = "/mnt/c/projects";

export async function GET() {
  try {
    const items = await scanProjects(DEFAULT_ROOT);
    return ok({ items });
  } catch (e) {
    return fail(
      {
        code: "IO_ERROR",
        message: "Failed to scan projects",
        details: String(e),
      },
      500
    );
  }
}
