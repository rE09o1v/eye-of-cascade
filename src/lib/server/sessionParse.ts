import fs from "node:fs/promises";
import path from "node:path";

import type {
  AgentName,
  CodeChangeSummary,
  ErrorDetail,
  EventId,
  ISODateTimeString,
  SessionId,
  TimelineEvent,
  TimelineEventType,
} from "@/lib/domain/types";

import { DEFAULT_OPENCLAW_SESSIONS_DIR } from "@/lib/server/sessionLogs";

type JsonlRow = {
  id?: string;
  parentId?: string;
  timestamp?: string;
  type?: string;
  message?: { role?: string; content?: string; timestamp?: string };
};

function toEventId(id: string): EventId {
  return id as unknown as EventId;
}

function toIso(ts: string | undefined): ISODateTimeString {
  return (ts ?? new Date().toISOString()) as ISODateTimeString;
}

function guessAgentFromContent(content: string | undefined): AgentName {
  // NOTE: v1 heuristic. We'll improve when OpenClaw emits explicit agent info.
  // Examples we can see in current chat logs: "agent:interviewer" etc may appear.
  if (!content) return "main";
  const m = content.match(/agent:([a-z0-9-]+)/i);
  if (m?.[1]) return m[1].toLowerCase() as AgentName;
  return "main";
}

function mapEventType(row: JsonlRow): TimelineEventType | null {
  if (row.type === "message") {
    const role = row.message?.role;
    // Keep everything as chat for now; error detection is separate.
    if (role) return "chat";
  }
  return null;
}

function errorPreviewFromContent(content: string | undefined): string | null {
  if (!content) return null;
  if (/\b(error|exception|traceback|failed)\b/i.test(content)) {
    return content.slice(0, 120);
  }
  return null;
}

export async function loadSessionTimeline(
  sessionId: SessionId,
  sessionsDir: string = DEFAULT_OPENCLAW_SESSIONS_DIR
): Promise<{ events: TimelineEvent[]; errors: ErrorDetail[]; codeChange: CodeChangeSummary | null }> {
  const filePath = path.join(sessionsDir, `${String(sessionId)}.jsonl`);
  const text = await fs.readFile(filePath, "utf-8");
  const lines = text.split(/\r?\n/).filter(Boolean);

  const events: TimelineEvent[] = [];
  const errors: ErrorDetail[] = [];

  for (const line of lines) {
    let row: JsonlRow;
    try {
      row = JSON.parse(line) as JsonlRow;
    } catch {
      continue;
    }

    const type = mapEventType(row);
    if (!type) continue;

    const content = row.message?.content;
    const ts = toIso(row.message?.timestamp ?? row.timestamp);
    const agent = guessAgentFromContent(content);

    const preview = errorPreviewFromContent(content);
    const isError = preview !== null;

    const eventId = toEventId(row.id ?? `${ts}:${events.length}`);

    const ev: TimelineEvent = {
      eventId,
      ts,
      agent,
      type: isError ? "error" : type,
      errorPreview: preview,
      detailRef: isError ? String(eventId) : null,
    };
    events.push(ev);

    if (isError) {
      errors.push({
        eventId,
        message: preview ?? "error",
        stack: null,
        raw: content ?? "",
      });
    }
  }

  // v1: codeChange is still null; will be implemented with git mapping.
  return { events, errors, codeChange: null };
}
