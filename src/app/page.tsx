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
  const [searchQuery, setSearchQuery] = useState("");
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
        if (items.length > 0 && !selectedProjectId) {
          setSelectedProjectId(items[0].projectId);
        }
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

  useEffect(() => {
    if (!selectedProjectId) return;
    
    let cancelled = false;
    let timer: number | undefined;

    async function tick() {
      setLoadingSessions(true);
      try {
        const items = await fetchSessions(selectedProjectId!);
        if (cancelled) return;
        setSessions(items);
      } catch (e) {
        if (cancelled) return;
        console.error("Failed to fetch sessions:", e);
      } finally {
        if (!cancelled) setLoadingSessions(false);
        timer = window.setTimeout(tick, 10000);
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [selectedProjectId]);

  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;
    const q = searchQuery.toLowerCase();
    return sessions.filter(s => 
      (s.title?.toLowerCase().includes(q)) || 
      (s.sessionId.toLowerCase().includes(q))
    );
  }, [sessions, searchQuery]);

  const selectedProject = useMemo(() => 
    projects.find(p => p.projectId === selectedProjectId),
    [projects, selectedProjectId]
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 p-4 font-sans selection:bg-indigo-500/30">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="h-8 w-1 bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]"></div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">
              Eye of Cascade
            </h1>
          </div>
          <p className="text-xs text-zinc-500 font-medium ml-4">エージェントの活動とコードの変遷を可視化</p>
        </header>

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 backdrop-blur-sm">
            {error}
          </div>
        )}

        {/* Project Selector */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">プロジェクトを選択</h2>
          <div className="flex flex-wrap gap-2">
            {loadingProjects ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 w-32 animate-pulse rounded-xl bg-zinc-900 border border-zinc-800"></div>
              ))
            ) : (
              projects.map((p) => (
                <button
                  key={p.projectId}
                  onClick={() => setSelectedProjectId(p.projectId)}
                  className={`relative overflow-hidden rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
                    p.projectId === selectedProjectId
                      ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.1)]"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {p.name}
                  {p.projectId === selectedProjectId && (
                    <span className="absolute bottom-0 left-0 h-0.5 w-full bg-indigo-500"></span>
                  )}
                </button>
              ))
            )}
          </div>
        </section>

        {/* Sessions Area */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">
              セッション履歴 <span className="ml-2 text-zinc-600">({selectedProject?.name})</span>
            </h2>
            
            {/* Search Bar */}
            <div className="relative group max-w-md w-full">
              <input
                type="text"
                placeholder="セッションを検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-10 py-2.5 text-sm text-zinc-200 outline-none transition-all focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10"
              />
              <svg className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500 group-focus-within:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {loadingSessions && sessions.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-900 border border-zinc-800"></div>
              ))}
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-zinc-800">
              <p className="text-sm text-zinc-500">セッションが見つかりません</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSessions.map((s) => (
                <Link
                  key={s.sessionId}
                  href={`/sessions/${s.sessionId}`}
                  className="group relative flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-all duration-300 hover:border-zinc-700 hover:bg-zinc-900/60 hover:shadow-[0_8px_30px_rgb(0,0,0,0.4)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                        {s.title || "無題のセッション"}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800/50 px-1.5 py-0.5 rounded border border-zinc-700/50">
                        {s.sessionId.slice(0, 8)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-6 flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">
                      {s.startedAt ? new Date(s.startedAt).toLocaleString("ja-JP", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "不明な日時"}
                    </span>
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-zinc-400 opacity-0 transition-all group-hover:opacity-100 group-hover:bg-indigo-500 group-hover:text-white">
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <footer className="pt-10 pb-6 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
            Eye of Cascade v1.0 • Built for Daiki
          </p>
        </footer>
      </div>
    </div>
  );
}
