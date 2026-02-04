import fs from "node:fs/promises";

export type SubagentOutcome = { status: "ok" } | { status: "error"; error?: string };

export type SubagentRunEntry = {
  runId: string;
  childSessionKey: string;
  requesterSessionKey: string;
  requesterDisplayKey?: string;
  task?: string;
  label?: string;
  startedAt?: number;
  endedAt?: number;
  outcome?: SubagentOutcome;
};

type RegistryFile = {
  version: number;
  runs: Record<string, SubagentRunEntry>;
};

export const DEFAULT_SUBAGENT_REGISTRY_PATH = "/home/daiki/.openclaw/subagents/runs.json";

export async function loadSubagentRuns(registryPath: string = DEFAULT_SUBAGENT_REGISTRY_PATH): Promise<SubagentRunEntry[]> {
  const raw = await fs.readFile(registryPath, "utf-8");
  const parsed = JSON.parse(raw) as RegistryFile;
  const runs = parsed?.runs ?? {};
  return Object.values(runs).filter((r) => r && typeof r.runId === "string");
}

export function tsToIso(tsMs: number): string {
  return new Date(tsMs).toISOString();
}
