"use client";

import type { HistoryEntry } from "@/lib/history";
import { Dialog } from "./Dialog";
import { smallButton } from "./ui";

type Props = {
  open: boolean;
  onClose: () => void;
  entries: HistoryEntry[];
  currentId?: string;
  onOpenEntry: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
};

// A slide-over panel on the right, built on the shared native-<dialog> modal.
export function HistoryDrawer({ open, onClose, entries, currentId, onOpenEntry, onDelete, onClear }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="history-title"
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l border-white/10"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 id="history-title" className="text-lg font-semibold">
            History
          </h2>
          <button type="button" onClick={onClose} className={smallButton}>
            Close
          </button>
        </header>

        {entries.length === 0 ? (
          <p className="p-5 text-sm text-zinc-400">
            No saved generations yet. Each release kit you generate is saved here, in this browser only.
          </p>
        ) : (
          <ul className="flex-1 space-y-2 overflow-y-auto p-4">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className={`rounded-lg border p-3 ${entry.id === currentId ? "border-amber-400/50 bg-amber-400/5" : "border-white/10"}`}
              >
                <p className="line-clamp-2 text-sm text-zinc-100">{entry.input.topic}</p>
                <p className="mt-1 text-xs text-zinc-400">
                  {entry.input.type} · {entry.input.tone} · {entry.input.language}
                  {entry.demo && " · demo"}
                </p>
                <p className="text-xs text-zinc-400">
                  <time dateTime={new Date(entry.createdAt).toISOString()}>
                    {new Date(entry.createdAt).toLocaleString()}
                  </time>
                </p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => onOpenEntry(entry)} className={smallButton}>
                    {entry.id === currentId ? "Open (current)" : "Open"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    className={`${smallButton} hover:border-red-400/60 hover:text-red-300`}
                    aria-label={`Delete "${entry.input.topic.slice(0, 40)}"`}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {entries.length > 0 && (
          <footer className="border-t border-white/10 p-4">
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete all saved generations? This can't be undone.")) onClear();
              }}
              className={`${smallButton} w-full hover:border-red-400/60 hover:text-red-300`}
            >
              Clear all history
            </button>
          </footer>
        )}
      </div>
    </Dialog>
  );
}
