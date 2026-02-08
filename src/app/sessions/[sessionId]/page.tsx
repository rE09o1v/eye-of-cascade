"use client";

import { useEffect, useMemo, useState, use } from "react";
import Link from "next/link";

import type { ErrorDetail, TimelineEvent } from "@/lib/domain/types";
import { fetchSessionDetail } from "@/lib/client/api";
import { Panel } from "@/components/ui/Panel";
import { Drawer } from "@/components/ui/Drawer";

function formatTs(ts: unknown): string {
  // server returns ISO string; older bugs may return number.
  if (typeof ts === "number") {
    const d = new Date(ts);
    return isNaN(d.getTime()) ? String(ts) : d.toLocaleTimeString("ja-JP", { hour12: false });
  }
  if (typeof ts === "string") {
    const d = new Date(ts);
    if (!isNaN(d.getTime())) return d.toLocaleTimeString("ja-JP", { hour12: false });
    return ts;
  }
  return "";
}

function badgeClass(type: string): string {
  const base =
    "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium";

  switch (type) {
    case "error":
      return `${base} border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950 dark:text-red-300`;
    case "spawn":
      return `${base} border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950 dark:text-sky-300`;
    case "complete":
      return `${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950 dark:text-emerald-300`;
    case "chat":
    default:
      return `${base} border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200`;
  }
}

export default function SessionDetailPage({ params: paramsPromise }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(paramsPromise);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [errors, setErrors] = useState<ErrorDetail[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedError, setSelectedError] = useState<ErrorDetail | null>(null);

  useEffect(() => {
    if (!sessionId || sessionId === "undefined") return;

    let cancelled = false;
    let timer: number | undefined;

    async function tick() {
      setLoading(true);
      setError(null);
      try {
        const d = await fetchSessionDetail(sessionId);
        if (cancelled) return;
        setEvents(d.events);
        setErrors(d.errors);
      } catch (e) {
        if (cancelled) return;
        setError(String(e));
      } finally {
        if (!cancelled) setLoading(false);
        timer = window.setTimeout(tick, 10000); // 10s poll to be gentle
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [sessionId]);

  const errorsByEvent = useMemo(() => {
    const map = new Map<string, ErrorDetail>();
    for (const e of errors) map.set(e.eventId, e);
    return map;
  }, [errors]);

  function openError(ev: TimelineEvent) {
    const d = ev.detailRef ? errorsByEvent.get(ev.detailRef) : errorsByEvent.get(ev.eventId);
    if (!d) return;
    setSelectedError(d);
    setDrawerOpen(true);
  }

  return (
    <div className="min-h-screen bg-zinc-50 p-4 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <header className="flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-lg font-bold">セッション</h1>
            <div className="text-xs text-zinc-500">{sessionId}</div>
          </div>
          <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
            一覧へ
          </Link>
        </header>

        {error ? (
          <Panel>
            <div className="text-sm text-red-600 dark:text-red-400">{error}</div>
          </Panel>
        ) : null}

        <Panel>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold">タイムライン</div>
            <div className="text-xs text-zinc-500">{loading ? "更新中..." : ""}</div>
          </div>

          {!sessionId || sessionId === "undefined" ? (
             <div className="text-sm text-zinc-500">sessionIdが無効です</div>
          ) : events.length === 0 ? (
            <div className="text-sm text-zinc-500">{loading ? "読み込み中..." : "イベントがまだ無い（v1はstub）"}</div>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {events.map((ev) => (
                <li key={ev.eventId} className="py-2">
                  <button
                    className="w-full rounded-lg px-2 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    onClick={() => {
                      if (ev.type === "error") openError(ev);
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs text-zinc-500">{formatTs(ev.ts)}</div>
                      <div className="text-xs font-medium">{ev.agent}</div>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className={badgeClass(ev.type)}>{ev.type}</span>
                      {ev.type === "error" && ev.errorPreview ? (
                        <div className="line-clamp-1 text-right text-xs text-red-600 dark:text-red-400">{ev.errorPreview}</div>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Drawer
          open={drawerOpen}
          onClose={() => {
            setDrawerOpen(false);
            setSelectedError(null);
          }}
          title="エラー詳細"
        >
          {selectedError ? (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-semibold text-zinc-500">message</div>
                <pre className="whitespace-pre-wrap break-words rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{selectedError.message}</pre>
              </div>
              {selectedError.stack ? (
                <div>
                  <div className="text-xs font-semibold text-zinc-500">stack</div>
                  <pre className="whitespace-pre-wrap break-words rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{selectedError.stack}</pre>
                </div>
              ) : null}
              <div>
                <div className="text-xs font-semibold text-zinc-500">raw</div>
                <pre className="whitespace-pre-wrap break-words rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{selectedError.raw}</pre>
              </div>
            </div>
          ) : (
            <div className="text-sm text-zinc-500">詳細がありません</div>
          )}
        </Drawer>
      </div>
    </div>
  );
}
