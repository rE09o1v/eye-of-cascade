import { fail, ok } from "@/lib/server/http";
import { scanProjects } from "@/lib/server/projectScan";

// NOTE:
// - Windows path is assumed to be mounted as /mnt/c/projects in WSL runtime.
// - This can be moved to env later.
const DEFAULT_ROOTS = ["/mnt/c/projects", "/home/daiki/.openclaw/workspace", "/home/daiki/clawd"];

export async function GET() {
  try {
    const items: any[] = [];
    for (const root of DEFAULT_ROOTS) {
      try {
        const found = await scanProjects(root);
        items.push(...found);
      } catch (e) {
        console.warn(`Failed to scan ${root}: ${e}`);
      }
    }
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
