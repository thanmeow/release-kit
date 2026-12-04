"use client";

import { useEffect, useId, useRef, useState } from "react";
import { z } from "zod";
import { buildEmbed, DiscordPostSchema, maskWebhook } from "@/lib/discord-shared";
import { toEmbed } from "@/lib/embed";
import { coverFor, draftFromKit, releaseDataFromDraft, ReleaseDataSchema, releasePath, type ReleaseDraft } from "@/lib/release";
import type { FormValues, ReleaseKit } from "@/lib/schemas";
import { toast } from "@/lib/toast";
import { Dialog } from "./Dialog";
import { DiscordPreview } from "./DiscordPreview";
import { useSavedWebhook } from "./SettingsDialog";
import { inputClass, primarySmallButton, smallButton } from "./ui";

type Props = {
  kit: ReleaseKit;
  input: FormValues;
  release?: ReleaseDraft;
  /** Saves the media/cover links back to the release page form. */
  onSaveRelease: (draft: ReleaseDraft) => void;
  onOpenSettings: () => void;
  onClose: () => void;
};

type LinkChoice = "release" | "media" | "none";
// idle -> confirm -> posting -> idle (with a toast). The confirm step stops accidental posts.
type Phase = "idle" | "confirm" | "posting";

const httpUrl = z.url({ protocol: /^https?$/ });
/** Error message for a URL field, or null if it is empty or valid. */
const urlError = (value: string) =>
  value.trim() && !httpUrl.safeParse(value.trim()).success ? "Enter a full link starting with https://" : null;

export function DiscordDialog({ kit, input, release, onSaveRelease, onOpenSettings, onClose }: Props) {
  const id = useId();
  const savedWebhook = useSavedWebhook();
  const [serverWebhook, setServerWebhook] = useState<boolean | null>(null); // null = still checking
  const [announcement, setAnnouncement] = useState(kit.announcement);
  const [phase, setPhase] = useState<Phase>("idle");
  const inFlight = useRef(false); // guards against double posting, even on very fast double clicks

  // The release page form is the single source for these links: prefill from it, save back to it.
  const [baseDraft] = useState(() => release ?? draftFromKit(kit, input));
  const [mediaUrl, setMediaUrl] = useState(baseDraft.mediaUrl);
  const [coverUrl, setCoverUrl] = useState(baseDraft.coverUrl);
  const draft: ReleaseDraft = { ...baseDraft, mediaUrl: mediaUrl.trim(), coverUrl: coverUrl.trim() };
  const mediaError = urlError(mediaUrl);
  const coverError = urlError(coverUrl);

  // Ask the server whether it has a default webhook (it never sends the URL itself).
  useEffect(() => {
    fetch("/api/discord")
      .then((res) => res.json())
      .then((data: { serverWebhookConfigured?: boolean }) => setServerWebhook(Boolean(data.serverWebhookConfigured)))
      .catch(() => setServerWebhook(false));
  }, []);

  // What to link to: the release page (if it would be valid) or the YouTube/Spotify link.
  const releaseData = ReleaseDataSchema.safeParse(releaseDataFromDraft(draft, kit, input));
  const releaseLink = releaseData.success ? `${window.location.origin}${releasePath(releaseData.data)}` : undefined;
  const mediaLink = draft.mediaUrl && !mediaError ? draft.mediaUrl : undefined;
  // null = automatic: release page if possible, else the media link.
  const [chosenLink, setChosenLink] = useState<LinkChoice | null>(null);
  const available: Record<LinkChoice, boolean> = { release: Boolean(releaseLink), media: Boolean(mediaLink), none: true };
  const linkChoice: LinkChoice =
    chosenLink && available[chosenLink] ? chosenLink : releaseLink ? "release" : mediaLink ? "media" : "none";
  const url = linkChoice === "release" ? releaseLink : linkChoice === "media" ? mediaLink : undefined;
  const isLocalLink = linkChoice === "release" && /^http:\/\/(localhost|127\.0\.0\.1)/.test(window.location.origin);

  const post = {
    title: draft.title.trim() || kit.youtubeTitles[0] || input.topic.slice(0, 100),
    announcement,
    url,
    imageUrl: coverFor(coverError ? "" : draft.coverUrl, mediaLink),
    hashtags: kit.hashtags,
    webhookUrl: savedWebhook || undefined,
  };
  const check = DiscordPostSchema.safeParse(post);
  const problem =
    mediaError || coverError ? "Fix the links above to post." : check.success ? null : check.error.issues[0]?.message;
  const hasWebhook = Boolean(savedWebhook) || serverWebhook === true;
  const destination = savedWebhook ? `your webhook (${maskWebhook(savedWebhook)})` : "the studio's default webhook";

  /** Save edited links back to the release page form (only if they changed). */
  function saveLinks() {
    if (draft.mediaUrl !== baseDraft.mediaUrl || draft.coverUrl !== baseDraft.coverUrl) onSaveRelease(draft);
  }

  function close() {
    if (phase === "posting") return; // don't close mid-post
    saveLinks();
    onClose();
  }

  async function send() {
    if (inFlight.current || !check.success) return;
    inFlight.current = true;
    setPhase("posting");
    try {
      const res = await fetch("/api/discord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(check.data),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? `Posting failed (HTTP ${res.status}).`);
      toast("Posted to Discord ✓");
      saveLinks();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Posting to Discord failed.", "error", 8000);
      setPhase("idle");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Dialog
      open
      // Escape / backdrop click. close() ignores it mid-post.
      onClose={close}
      labelledBy={`${id}-title`}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-white/10"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            Post to Discord
          </h2>
          <button type="button" onClick={close} disabled={phase === "posting"} className={smallButton}>
            Close
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label htmlFor={`${id}-msg`} className="mb-1 block text-sm font-medium text-zinc-300">
              Announcement
            </label>
            <textarea
              id={`${id}-msg`}
              rows={3}
              maxLength={2000}
              value={announcement}
              onChange={(e) => {
                setAnnouncement(e.target.value);
                setPhase("idle"); // editing after "Post" asks for confirmation again
              }}
              disabled={phase === "posting"}
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-media`} className="mb-1 block text-sm font-medium text-zinc-300">
                YouTube, Spotify or SoundCloud link
              </label>
              <input
                id={`${id}-media`}
                type="url"
                inputMode="url"
                placeholder="https://youtu.be/…"
                value={mediaUrl}
                onChange={(e) => {
                  setMediaUrl(e.target.value);
                  setPhase("idle");
                }}
                disabled={phase === "posting"}
                aria-invalid={Boolean(mediaError)}
                aria-describedby={`${id}-media-help`}
                className={inputClass}
              />
              <p id={`${id}-media-help`} className={`mt-1 text-xs ${mediaError ? "text-red-300" : "text-zinc-400"}`}>
                {mediaError ?? "Used for the title link; a YouTube video also gives a thumbnail."}
              </p>
            </div>
            <div>
              <label htmlFor={`${id}-cover`} className="mb-1 block text-sm font-medium text-zinc-300">
                Cover image URL
              </label>
              <input
                id={`${id}-cover`}
                type="url"
                inputMode="url"
                placeholder="https://…/cover.jpg"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value);
                  setPhase("idle");
                }}
                disabled={phase === "posting"}
                aria-invalid={Boolean(coverError)}
                aria-describedby={`${id}-cover-help`}
                className={inputClass}
              />
              <p id={`${id}-cover-help`} className={`mt-1 text-xs ${coverError ? "text-red-300" : "text-zinc-400"}`}>
                {coverError ?? "Shown as the thumbnail. Also saved to your release page."}
              </p>
            </div>
          </div>

          <fieldset>
            <legend className="mb-1 text-sm font-medium text-zinc-300">Link the title to</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-300">
              {(
                [
                  ["release", "Release page", !releaseLink],
                  ["media", mediaLink && toEmbed(mediaLink)?.kind === "youtube" ? "YouTube video" : "Video / track link", !mediaLink],
                  ["none", "No link", false],
                ] as const
              ).map(([value, label, disabled]) => (
                <label key={value} className={`flex items-center gap-2 ${disabled ? "opacity-40" : "cursor-pointer"}`}>
                  <input
                    type="radio"
                    name={`${id}-link`}
                    value={value}
                    checked={linkChoice === value}
                    disabled={disabled || phase === "posting"}
                    onChange={() => {
                      setChosenLink(value);
                      setPhase("idle");
                    }}
                    className="accent-amber-400"
                  />
                  {label}
                </label>
              ))}
            </div>
            {isLocalLink && (
              <p className="mt-1 text-xs text-amber-300">
                This release page link points to localhost, so it only works on your computer. Deploy the app to share it.
              </p>
            )}
          </fieldset>

          <div>
            <p className="mb-2 text-sm font-medium text-zinc-300">Preview</p>
            <DiscordPreview embed={buildEmbed(post)} />
          </div>
        </div>

        <footer className="space-y-3 border-t border-white/10 px-5 py-4">
          {serverWebhook === null && !savedWebhook ? (
            <p className="text-sm text-zinc-400">Checking webhook…</p>
          ) : !hasWebhook ? (
            <p className="text-sm text-amber-300">
              No Discord webhook is set up.{" "}
              <button type="button" onClick={onOpenSettings} className="underline underline-offset-2 hover:text-amber-200">
                Add your webhook in Settings
              </button>
              .
            </p>
          ) : problem ? (
            <p className="text-sm text-amber-300">{problem}</p>
          ) : phase === "idle" ? (
            <div className="flex justify-end">
              <button type="button" onClick={() => setPhase("confirm")} className={primarySmallButton}>
                Post to Discord
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2" role="group" aria-label="Confirm post">
              <p className="mr-auto text-sm text-zinc-300">Post this message to {destination}?</p>
              <button type="button" onClick={() => setPhase("idle")} disabled={phase === "posting"} className={smallButton}>
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={send}
                disabled={phase === "posting"}
                aria-busy={phase === "posting"}
                className={`${primarySmallButton} disabled:cursor-wait disabled:opacity-70`}
              >
                {phase === "posting" ? "Posting…" : "Yes, post it"}
              </button>
            </div>
          )}
        </footer>
      </div>
    </Dialog>
  );
}
