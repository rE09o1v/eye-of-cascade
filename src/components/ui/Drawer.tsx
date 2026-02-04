"use client";

import type { PropsWithChildren } from "react";

export function Drawer({ open, onClose, title, children }: PropsWithChildren<{ open: boolean; onClose: () => void; title?: string }>) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 max-h-[75vh] rounded-t-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-semibold">{title ?? "詳細"}</div>
          <button className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white" onClick={onClose}>
            閉じる
          </button>
        </div>
        <div className="overflow-auto text-sm">{children}</div>
      </div>
    </div>
  );
}
