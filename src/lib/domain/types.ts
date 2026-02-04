// Single source of truth for shared types.
// Integrator-owned (Pod B). Other pods should NOT modify without approval.

export type Brand<K, T extends string> = K & { readonly __brand: T };

export type ProjectId = Brand<string, "ProjectId">;
export type SessionId = Brand<string, "SessionId">;
export type EventId = Brand<string, "EventId">;

export type ISODateTimeString = string; // e.g. 2026-02-04T21:00:00.000+09:00

export type AgentName =
  | "main"
  | "inspector"
  | "orchestrator"
  | "qa-engineer"
  | "scribe"
  | "planner"
  | "interviewer"
  | (string & {});

export type TimelineEventType = "chat" | "spawn" | "complete" | "error";

export type Project = {
  projectId: ProjectId;
  name: string;
  rootPath: string;
  hasGit: boolean;
};

export type SessionSummary = {
  sessionId: SessionId;
  projectId?: ProjectId;
  title?: string;
  startedAt?: ISODateTimeString;
  endedAt?: ISODateTimeString;
};

export type TimelineEvent = {
  eventId: EventId;
  ts: ISODateTimeString;
  agent: AgentName;
  type: TimelineEventType;
  errorPreview?: string | null;
  detailRef?: string | null;
};

export type ErrorDetail = {
  eventId: EventId;
  message: string;
  stack?: string | null;
  raw: string;
};

export type CodeChangeSummary = {
  commitSha: string;
  files: string[];
  originAgent: AgentName;
};

export type ApiError = {
  code:
    | "VALIDATION_ERROR"
    | "NOT_FOUND"
    | "IO_ERROR"
    | "GIT_ERROR"
    | "INTERNAL_ERROR";
  message: string;
  details?: unknown;
};

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
