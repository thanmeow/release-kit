"use client";

import { useId, useState } from "react";
import { toEmbed } from "@/lib/embed";
import {
  draftFromKit,
  guessLinkLabel,
  LONG_LINK_WARNING,
  MAX_LINKS,
  releaseDataFromDraft,
  ReleaseDataSchema,
  releasePath,
  type ReleaseDraft,
} from "@/lib/release";
import type { FormValues, ReleaseKit } from "@/lib/schemas";
import { CopyButton } from "./CopyButton";
import { Dialog } from "./Dialog";
import { inputClass, primarySmallButton, smallButton } from "./ui";

type Props = {
  kit: ReleaseKit;
  input: FormValues;
  savedDraft?: ReleaseDraft;
  onSaveDraft: (draft: ReleaseDraft) => void;
  onClose: () => void;
};

const LINK_LABELS = ["Spotify", "Apple Music", "YouTube Music", "YouTube", "Instagram", "SoundCloud", "JioSaavn", "Website"];

const labelClass = "mb-1 block text-sm font-medium text-zinc-300";
const errorClass = "mt-1 text-xs text-red-300";

const MEDIA_HINT = {
  youtube: "YouTube video: it will be embedded as a player.",
  spotify: "Spotify: it will be embedded as a player.",
  soundcloud: "SoundCloud: it will be embedded as a player.",
} as const;

/**
 * Form for the shareable release page. Prefilled from the kit (title, short
 * description, credits); the user adds cover art, the video/track link and
 * up to 5 links. The share link is rebuilt live as they type.
 */
export function ReleasePageDialog({ kit, input, savedDraft, onSaveDraft, onClose }: Props) {
  const id = useId();
  const [draft, setDraft] = useState<ReleaseDraft>(() => savedDraft ?? draftFromKit(kit, input));
  const set = <K extends keyof ReleaseDraft>(key: K, value: ReleaseDraft[K]) => setDraft({ ...draft, [key]: value });

  // Validate exactly what will go in the URL, and map errors to fields.
  const result = ReleaseDataSchema.safeParse(releaseDataFromDraft(draft, kit, input));
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path.join(".");
      errors[key] ??= issue.message;
    }
  }
  const link = result.success ? `${window.location.origin}${releasePath(result.data)}` : null;
  const embed = toEmbed(draft.mediaUrl);

  function close() {
    onSaveDraft(draft);
    onClose();
  }

  function updateLink(index: number, patch: Partial<ReleaseDraft["links"][number]>) {
    set(
      "links",
      draft.links.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    );
  }

  return (
    <Dialog
      open
      onClose={close}
      labelledBy={`${id}-title`}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-white/10"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            Create release page
          </h2>
          <button type="button" onClick={close} className={smallButton}>
            Close
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label htmlFor={`${id}-t`} className={labelClass}>
              Title
            </label>
            <input id={`${id}-t`} value={draft.title} maxLength={150} onChange={(e) => set("title", e.target.value)} className={inputClass} />
            {errors.title && <p className={errorClass}>{errors.title}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-cover`} className={labelClass}>
                Cover image URL
              </label>
              <input
                id={`${id}-cover`}
                type="url"
                inputMode="url"
                placeholder="https://…/cover.jpg"
                value={draft.coverUrl}
                onChange={(e) => set("coverUrl", e.target.value)}
                className={inputClass}
              />
              {errors.coverUrl ? (
                <p className={errorClass}>{errors.coverUrl}</p>
              ) : (
                <p className="mt-1 text-xs text-zinc-400">A direct image link (also used for link previews).</p>
              )}
            </div>
            <div>
              <label htmlFor={`${id}-media`} className={labelClass}>
                YouTube, Spotify or SoundCloud link
              </label>
              <input
                id={`${id}-media`}
                type="url"
                inputMode="url"
                placeholder="https://youtu.be/…"
                value={draft.mediaUrl}
                onChange={(e) => set("mediaUrl", e.target.value)}
                className={inputClass}
              />
              {errors.mediaUrl ? (
                <p className={errorClass}>{errors.mediaUrl}</p>
              ) : draft.mediaUrl.trim() ? (
                <p className={`mt-1 text-xs ${embed ? "text-emerald-300" : "text-amber-300"}`}>
                  {embed ? MEDIA_HINT[embed.kind] : "This link can't be embedded, so it will show as a button."}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-desc`} className={labelClass}>
              Description
            </label>
            <textarea id={`${id}-desc`} rows={5} maxLength={2000} value={draft.description} onChange={(e) => set("description", e.target.value)} className={inputClass} />
          </div>

          <div>
            <label htmlFor={`${id}-credits`} className={labelClass}>
              Credits
            </label>
            <textarea
              id={`${id}-credits`}
              rows={3}
              maxLength={1000}
              placeholder={"Vocals: …\nProduction: …"}
              value={draft.credits}
              onChange={(e) => set("credits", e.target.value)}
              className={inputClass}
            />
          </div>

          <fieldset>
            <legend className={labelClass}>
              Links ({draft.links.length}/{MAX_LINKS})
            </legend>
            <datalist id={`${id}-labels`}>
              {LINK_LABELS.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <ul className="space-y-2">
              {draft.links.map((link, i) => (
                <li key={i}>
                  <div className="flex gap-2">
                    <input
                      aria-label={`Link ${i + 1} label`}
                      list={`${id}-labels`}
                      placeholder="Label"
                      maxLength={40}
                      value={link.label}
                      onChange={(e) => updateLink(i, { label: e.target.value })}
                      className={`${inputClass} w-36 shrink-0`}
                    />
                    <input
                      aria-label={`Link ${i + 1} URL`}
                      type="url"
                      inputMode="url"
                      placeholder="https://…"
                      value={link.url}
                      onChange={(e) => updateLink(i, { url: e.target.value })}
                      // Fill in the label from the URL (e.g. Spotify) if it's still empty.
                      onBlur={() => !link.label.trim() && updateLink(i, { label: guessLinkLabel(link.url.trim()) })}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => set("links", draft.links.filter((_, j) => j !== i))}
                      className={smallButton}
                      aria-label={`Remove link ${i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                  {(errors[`links.${i}.label`] || errors[`links.${i}.url`]) && (
                    <p className={errorClass}>{errors[`links.${i}.url`] ?? errors[`links.${i}.label`]}</p>
                  )}
                </li>
              ))}
            </ul>
            {draft.links.length < MAX_LINKS && (
              <button type="button" onClick={() => set("links", [...draft.links, { label: "", url: "" }])} className={`${smallButton} mt-2`}>
                + Add link
              </button>
            )}
          </fieldset>

          <p className="text-xs text-zinc-400">
            The page also shows the {kit.hashtags.length} hashtags from your kit. Everything is stored in the link itself: no account or database.
          </p>
        </div>

        <footer className="space-y-2 border-t border-white/10 px-5 py-4">
          {link ? (
            <>
              <label htmlFor={`${id}-link`} className="sr-only">
                Shareable link
              </label>
              <input id={`${id}-link`} readOnly value={link} onFocus={(e) => e.target.select()} className={`${inputClass} font-mono text-xs`} />
              {link.length > LONG_LINK_WARNING && (
                <p className="text-xs text-amber-300">
                  This link is {link.length} characters long. Some apps may cut it off; shorten the description to make it shorter.
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <CopyButton text={link} label="Copy link" onCopy={() => onSaveDraft(draft)} />
                <a href={link} target="_blank" rel="noopener noreferrer" onClick={() => onSaveDraft(draft)} className={primarySmallButton}>
                  Open page ↗
                </a>
              </div>
            </>
          ) : (
            <p className="text-sm text-amber-300">Fix the highlighted fields to get your link.</p>
          )}
        </footer>
      </div>
    </Dialog>
  );
}
