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

type EocEventPayload = {
  kind: "subagent_spawn" | "subagent_complete" | "subagent_error";
  runId?: string;
  childSessionKey?: string;
  agentId?: string;
  label?: string;
  error?: string;
};

function toEventId(id: string): EventId {
  return id as unknown as EventId;
}

function toIso(ts: string | undefined): ISODateTimeString {
  return (ts ?? new Date().toISOString()) as ISODateTimeString;
}

function guessAgentFromContent(content: string | undefined): AgentName {
  // NOTE: heuristic for plain chat messages.
  if (!content) return "main";
  const m = content.match(/agent:([a-z0-9-]+)/i);
  if (m?.[1]) return m[1].toLowerCase() as AgentName;
  return "main";
}

function parseEocEvent(content: string | undefined): EocEventPayload | null {
  if (!content) return null;

  // chat.inject adds a label prefix like: "[EOC]\n\n..."
  // So we search for the marker anywhere in the message.
  const marker = "EOC_EVENT ";
  const idx = content.indexOf(marker);
  if (idx < 0) return null;

  const raw = content.slice(idx + marker.length).trim();
  try {
    const parsed = JSON.parse(raw) as EocEventPayload;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.kind !== "subagent_spawn" && parsed.kind !== "subagent_complete" && parsed.kind !== "subagent_error") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function mapEocKindToType(kind: EocEventPayload["kind"]): TimelineEventType {
  switch (kind) {
    case "subagent_spawn":
      return "spawn";
    case "subagent_complete":
      return "complete";
    case "subagent_error":
      return "error";
  }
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

    if (row.type !== "message") continue;

    const content = row.message?.content;
    const ts = toIso(row.message?.timestamp ?? row.timestamp);
    const eventId = toEventId(row.id ?? `${ts}:${events.length}`);

    // Eye of Cascade injected lifecycle events (spawn/complete/error)
    const eoc = parseEocEvent(content);
    if (eoc) {
      const type = mapEocKindToType(eoc.kind);
      const agent: AgentName = (eoc.agentId?.toLowerCase() as AgentName) ?? "main";
      const preview = type === "error" ? (eoc.error ?? "subagent error") : null;

      events.push({
        eventId,
        ts,
        agent,
        type,
        errorPreview: preview,
        detailRef: type === "error" ? String(eventId) : null,
      });

      if (type === "error") {
        errors.push({
          eventId,
          message: preview ?? "error",
          stack: null,
          raw: content ?? "",
        });
      }

      continue;
    }

    // Plain chat messages
    const agent = guessAgentFromContent(content);

    const preview = errorPreviewFromContent(content);
    const isError = preview !== null;

    events.push({
      eventId,
      ts,
      agent,
      type: isError ? "error" : "chat",
      errorPreview: preview,
      detailRef: isError ? String(eventId) : null,
    });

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
