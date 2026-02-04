import type { ApiResponse, Project, SessionSummary, TimelineEvent, ErrorDetail, CodeChangeSummary } from "@/lib/domain/types";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export async function fetchProjects(): Promise<Project[]> {
  const r = await getJson<ApiResponse<{ items: Project[] }>>("/api/projects");
  if (!r.ok) throw new Error(r.error.message);
  return r.data.items;
}

export async function fetchSessions(projectId?: string): Promise<SessionSummary[]> {
  const url = projectId ? `/api/sessions?projectId=${encodeURIComponent(projectId)}` : "/api/sessions";
  const r = await getJson<ApiResponse<{ items: SessionSummary[] }>>(url);
  if (!r.ok) throw new Error(r.error.message);
  return r.data.items;
}

export async function fetchSessionDetail(sessionId: string): Promise<{
  sessionId: string;
  events: TimelineEvent[];
  errors: ErrorDetail[];
  codeChange: CodeChangeSummary | null;
}> {
  const r = await getJson<
    ApiResponse<{ sessionId: string; events: TimelineEvent[]; errors: ErrorDetail[]; codeChange: CodeChangeSummary | null }>
  >(`/api/sessions/${encodeURIComponent(sessionId)}`);
  if (!r.ok) throw new Error(r.error.message);
  return r.data;
}
