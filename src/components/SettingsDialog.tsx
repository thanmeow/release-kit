"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { isDiscordWebhookUrl, maskWebhook } from "@/lib/discord-shared";
import { getSavedWebhook, getServerSavedWebhook, saveWebhook, subscribeSettings } from "@/lib/settings";
import { toast } from "@/lib/toast";
import { Dialog } from "./Dialog";
import { inputClass, primarySmallButton, smallButton } from "./ui";

/** Hook for the saved webhook, kept in sync with localStorage. */
export function useSavedWebhook() {
  return useSyncExternalStore(subscribeSettings, getSavedWebhook, getServerSavedWebhook);
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const id = useId();
  const saved = useSavedWebhook();
  const [draft, setDraft] = useState(saved);
  const [show, setShow] = useState(false);
  const trimmed = draft.trim();
  const invalid = trimmed !== "" && !isDiscordWebhookUrl(trimmed);

  function save() {
    if (invalid) return;
    if (saveWebhook(trimmed)) {
      toast(trimmed ? "Discord webhook saved in this browser." : "Discord webhook removed.");
      onClose();
    } else {
      toast("Couldn't save: this browser is blocking local storage.", "error");
    }
  }

  return (
    <Dialog open onClose={onClose} labelledBy={`${id}-title`} className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-white/10">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            Settings
          </h2>
          <button type="button" onClick={onClose} className={smallButton}>
            Close
          </button>
        </header>

        <div className="space-y-3 px-5 py-4">
          <label htmlFor={`${id}-hook`} className="block text-sm font-medium text-zinc-300">
            Your Discord webhook URL
          </label>
          <div className="flex gap-2">
            {/* Masked by default so it doesn't leak in screenshots or screen recordings. */}
            <input
              id={`${id}-hook`}
              type={show ? "text" : "password"}
              autoComplete="off"
              spellCheck={false}
              placeholder="https://discord.com/api/webhooks/…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-invalid={invalid}
              aria-describedby={`${id}-help`}
              className={`${inputClass} font-mono`}
            />
            <button type="button" onClick={() => setShow(!show)} className={smallButton} aria-pressed={show}>
              {show ? "Hide" : "Show"}
            </button>
          </div>
          {invalid && (
            <p className="text-xs text-red-300">
              Only Discord webhook URLs are allowed: https://discord.com/api/webhooks/&lt;id&gt;/&lt;token&gt;
            </p>
          )}
          <div id={`${id}-help`} className="space-y-2 text-xs text-zinc-400">
            <p>
              {saved ? `Currently using: ${maskWebhook(saved)}` : "Not set: posts go to the studio's default webhook, if the server has one."}
            </p>
            <p>
              In Discord: Server Settings → Integrations → Webhooks → New Webhook → Copy Webhook URL. It&apos;s stored only in this
              browser and sent to the server just when you post. Anyone with the URL can post to that channel, so keep it private.
            </p>
          </div>
        </div>

        <footer className="flex justify-between gap-2 border-t border-white/10 px-5 py-4">
          <button
            type="button"
            onClick={() => setDraft("")}
            disabled={!draft}
            className={`${smallButton} hover:border-red-400/60 hover:text-red-300`}
          >
            Clear
          </button>
          <button type="submit" disabled={invalid} className={`${primarySmallButton} disabled:cursor-not-allowed disabled:opacity-50`}>
            Save
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
