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
import { resolveSessionKeyBySessionId } from "@/lib/server/sessionKeyMap";
import { loadSubagentRuns, tsToIso } from "@/lib/server/subagentRegistry";

type JsonlRow = {
  id?: string;
  parentId?: string;
  timestamp?: string;
  type?: string;
  message?: { role?: string; content?: unknown; timestamp?: string };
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

function contentToText(content: unknown): string {
  // OpenClaw transcript stores message.content as an array of content blocks.
  // Example: [{ type: "text", text: "..." }]
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((c) => {
        if (typeof c === "string") return c;
        if (c && typeof c === "object" && "text" in c) {
          const maybeText = (c as { text?: unknown }).text;
          if (typeof maybeText === "string") return maybeText;
        }
        return "";
      })
      .join("");
  }
  return "";
}

function guessAgentFromText(text: string): AgentName {
  if (!text) return "main";
  const m = text.match(/agent:([a-z0-9-]+)/i);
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
  
  let text: string;
  try {
    text = await fs.readFile(filePath, "utf-8");
  } catch (e) {
    return { events: [], errors: [], codeChange: null };
  }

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

    const contentRaw = row.message?.content;
    const text = contentToText(contentRaw);
    const ts = toIso(row.message?.timestamp ?? row.timestamp);
    const eventId = toEventId(row.id ?? `${ts}:${events.length}`);

    // Eye of Cascade injected lifecycle events (spawn/complete/error)
    const eoc = parseEocEvent(text);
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
          raw: text,
        });
      }

      continue;
    }

    // Plain chat messages
    const agent = guessAgentFromText(text);

    const preview = errorPreviewFromContent(text);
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
        raw: text,
      });
    }
  }

  // Add structured spawn/complete/error events from OpenClaw subagent registry (long-term stable).
  try {
    const sessionKey = await resolveSessionKeyBySessionId(String(sessionId));
    if (sessionKey) {
      const runs = await loadSubagentRuns();
      for (const r of runs) {
        if (r.requesterSessionKey !== sessionKey) continue;

        if (typeof r.startedAt === "number") {
          events.push({
            eventId: toEventId(`spawn:${r.runId}`),
            ts: tsToIso(r.startedAt) as ISODateTimeString,
            agent: (r.childSessionKey.split(":")[1] as AgentName) ?? "main",
            type: "spawn",
            errorPreview: null,
            detailRef: null,
          });
        }

        if (typeof r.endedAt === "number") {
          const isErr = r.outcome?.status === "error";
          const preview = isErr ? (r.outcome?.error ?? "subagent error") : null;
          const eventId = toEventId(`end:${r.runId}`);
          events.push({
            eventId,
            ts: tsToIso(r.endedAt) as ISODateTimeString,
            agent: (r.childSessionKey.split(":")[1] as AgentName) ?? "main",
            type: isErr ? "error" : "complete",
            errorPreview: preview,
            detailRef: isErr ? String(eventId) : null,
          });
          if (isErr) {
            errors.push({
              eventId,
              message: preview ?? "error",
              stack: null,
              raw: JSON.stringify(r),
            });
          }
        }
      }
    }
  } catch {
    // ignore registry read failures for v1
  }

  // Sort by timestamp to merge chat + lifecycle events.
  events.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));

  // v1: codeChange is still null; will be implemented with git mapping.
  return { events, errors, codeChange: null };
}
