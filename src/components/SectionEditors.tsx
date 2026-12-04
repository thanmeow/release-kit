"use client";

// Inline editors for the result cards. Each editor keeps its own draft and only
// hands the value back on Save, so Cancel (or Escape) throws the draft away.
// Cmd/Ctrl+Enter saves.

import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { countClass, TITLE_MAX } from "./TitleList";
import { inputClass, primarySmallButton, smallButton } from "./ui";

type EditorProps<T> = { value: T; onSave: (value: T) => void; onCancel: () => void };

function EditorForm({ onSubmit, onCancel, children }: { onSubmit: () => void; onCancel: () => void; children: ReactNode }) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }
  function handleKeyDown(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit();
    }
  }
  return (
    <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-3">
      {children}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={smallButton}>
          Cancel
        </button>
        <button type="submit" className={primarySmallButton}>
          Save
        </button>
      </div>
    </form>
  );
}

/** One block of text (description, captions, announcement). */
export function TextEditor({ label, rows = 8, value, onSave, onCancel }: EditorProps<string> & { label: string; rows?: number }) {
  const [draft, setDraft] = useState(value);
  return (
    <EditorForm onSubmit={() => onSave(draft.trim())} onCancel={onCancel}>
      <textarea
        aria-label={label}
        autoFocus
        rows={rows}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className={`${inputClass} font-mono leading-relaxed`}
      />
    </EditorForm>
  );
}

/** A list edited as one item per line (hashtags, tags, thumbnail text). */
export function ListEditor({ label, value, onSave, onCancel }: EditorProps<string[]> & { label: string }) {
  const id = useId();
  const [draft, setDraft] = useState(value.join("\n"));
  const items = draft.split("\n").map((line) => line.trim()).filter(Boolean);
  return (
    <EditorForm onSubmit={() => onSave(items)} onCancel={onCancel}>
      <textarea
        aria-label={label}
        aria-describedby={`${id}-hint`}
        autoFocus
        rows={Math.min(Math.max(value.length, 4), 15)}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className={`${inputClass} font-mono`}
      />
      <p id={`${id}-hint`} className="text-xs text-zinc-400">
        One per line · {items.length} {items.length === 1 ? "item" : "items"}
      </p>
    </EditorForm>
  );
}

/** YouTube titles, with a live character count per title. */
export function TitlesEditor({ value, onSave, onCancel }: EditorProps<string[]>) {
  const [draft, setDraft] = useState(value);
  return (
    <EditorForm onSubmit={() => onSave(draft.map((t) => t.trim()).filter(Boolean))} onCancel={onCancel}>
      <ol className="space-y-2">
        {draft.map((title, i) => {
          const len = [...title].length;
          return (
            <li key={i} className="flex items-center gap-2">
              <input
                aria-label={`Title ${i + 1}`}
                autoFocus={i === 0}
                value={title}
                onChange={(e) => setDraft(draft.map((t, j) => (j === i ? e.target.value : t)))}
                className={inputClass}
              />
              <span className={`w-14 shrink-0 text-right text-xs tabular-nums ${countClass(len)}`}>
                {len}/{TITLE_MAX}
              </span>
            </li>
          );
        })}
      </ol>
    </EditorForm>
  );
}

/** YouTube Shorts title + caption. */
export function ShortsEditor({ value, onSave, onCancel }: EditorProps<{ title: string; caption: string }>) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  return (
    <EditorForm onSubmit={() => onSave({ title: draft.title.trim(), caption: draft.caption.trim() })} onCancel={onCancel}>
      <div>
        <label htmlFor={`${id}-title`} className="mb-1 block text-xs text-zinc-400">
          Title
        </label>
        <input
          id={`${id}-title`}
          autoFocus
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-caption`} className="mb-1 block text-xs text-zinc-400">
          Caption
        </label>
        <textarea
          id={`${id}-caption`}
          rows={4}
          value={draft.caption}
          onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
          className={inputClass}
        />
      </div>
    </EditorForm>
  );
}
