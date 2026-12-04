// User settings in localStorage (currently: their own Discord webhook URL).
// Same pattern as history.ts: try/catch around storage, plus a tiny store for useSyncExternalStore.
import { isDiscordWebhookUrl } from "./discord-shared";

const WEBHOOK_KEY = "release-kit:discord-webhook";
const listeners = new Set<() => void>();

/** The saved webhook, or "" if none (or if the saved value is no longer valid). */
export function getSavedWebhook(): string {
  try {
    const value = localStorage.getItem(WEBHOOK_KEY) ?? "";
    return isDiscordWebhookUrl(value) ? value : "";
  } catch {
    return "";
  }
}

export const getServerSavedWebhook = () => "";

/** Saves (or with "" clears) the webhook. Returns false if storage is unavailable. */
export function saveWebhook(url: string): boolean {
  let ok = true;
  try {
    if (url) localStorage.setItem(WEBHOOK_KEY, url.trim());
    else localStorage.removeItem(WEBHOOK_KEY);
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}

export function subscribeSettings(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === WEBHOOK_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}
