"use client";

import { useState, type ReactNode } from "react";
import { CopyButton } from "./CopyButton";
import { smallButton } from "./ui";

type Props = {
  title: string;
  copyText: string;
  children: ReactNode;
  /** Renders the inline editor. Call `close` after saving or cancelling. */
  renderEditor: (close: () => void) => ReactNode;
  onRegenerate: () => void;
  regenerating?: boolean;
  error?: string;
  className?: string;
};

export function ResultCard({ title, copyText, children, renderEditor, onRegenerate, regenerating = false, error, className = "" }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <section
      className={`rounded-2xl border border-white/10 bg-zinc-900/60 p-5 shadow-lg shadow-black/30 backdrop-blur transition-colors hover:border-white/20 ${className}`}
      aria-label={title}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/80">{title}</h3>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onRegenerate}
              disabled={regenerating}
              className={smallButton}
              aria-label={`Regenerate ${title}`}
            >
              {regenerating ? "Regenerating…" : "↻ Regenerate"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={regenerating}
              className={smallButton}
              aria-label={`Edit ${title}`}
            >
              Edit
            </button>
            <CopyButton text={copyText} />
          </div>
        )}
      </header>

      {editing ? (
        renderEditor(() => setEditing(false))
      ) : (
        <div aria-busy={regenerating} className={`transition-opacity ${regenerating ? "animate-pulse opacity-40" : ""}`}>
          {children}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}
