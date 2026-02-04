"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import type { Project, SessionSummary } from "@/lib/domain/types";
import { fetchProjects, fetchSessions } from "@/lib/client/api";
import { Panel } from "@/components/ui/Panel";

export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingProjects(true);
      setError(null);
      try {
        const items = await fetchProjects();
        if (cancelled) return;
        setProjects(items);
        // default select first project (mobile-first convenience)
        setSelectedProjectId(items[0]?.projectId ?? null);
      } catch (e) {
        if (cancelled) return;
        setError(String(e));
      } finally {
        if (!cancelled) setLoadingProjects(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // polling sessions list
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function tick() {
      setLoadingSessions(true);
      setError(null);
      try {
        const items = await fetchSessions(selectedProjectId ?? undefined);
        if (cancelled) return;
        setSessions(items);
      } catch (e) {
        if (cancelled) return;
        setError(String(e));
      } finally {
        if (!cancelled) setLoadingSessions(false);
        timer = window.setTimeout(tick, 5000);
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [selectedProjectId]);

  const projectName = useMemo(() => {
    const p = projects.find((x) => x.projectId === selectedProjectId);
    return p?.name ?? "";
  }, [projects, selectedProjectId]);

  return (
    <div className="min-h-screen bg-zinc-50 p-4 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <header className="flex items-baseline justify-between">
          <h1 className="text-lg font-bold">Eye of Cascade</h1>
          <div className="text-xs text-zinc-500">一覧 → セッション → タイムライン</div>
        </header>

        {error ? (
          <Panel>
            <div className="text-sm text-red-600 dark:text-red-400">{error}</div>
          </Panel>
        ) : null}

        <Panel>
          <div className="mb-2 text-sm font-semibold">プロジェクト</div>
          {loadingProjects ? (
            <div className="text-sm text-zinc-500">読み込み中...</div>
          ) : projects.length === 0 ? (
            <div className="text-sm text-zinc-500">見つからない…（/mnt/c/projects をスキャン中）</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {projects.map((p) => (
                <button
                  key={p.projectId}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    p.projectId === selectedProjectId
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                  }`}
                  onClick={() => setSelectedProjectId(p.projectId)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold">セッション</div>
            <div className="text-xs text-zinc-500">{projectName ? `project: ${projectName}` : ""}</div>
          </div>

          {loadingSessions ? (
            <div className="text-sm text-zinc-500">読み込み中...</div>
          ) : sessions.length === 0 ? (
            <div className="text-sm text-zinc-500">セッションがまだ無い（v1はstub）</div>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {sessions.map((s) => (
                <li key={s.sessionId} className="py-2">
                  <Link className="block rounded-lg px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900" href={`/sessions/${s.sessionId}`}>
                    <div className="text-sm font-medium">{s.title ?? s.sessionId}</div>
                    <div className="text-xs text-zinc-500">
                      {s.startedAt ?? ""} {s.endedAt ? `→ ${s.endedAt}` : ""}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <footer className="py-2 text-center text-xs text-zinc-500">
          v1: chat/spawn/complete/error + 最新コミットの変更ファイル一覧（予定）
        </footer>
      </div>
    </div>
  );
}
