// Server-only: posts to a Discord webhook. The webhook URL contains a secret
// token, so it is never logged or included in any response.
import { buildEmbed, type DiscordPost } from "./discord-shared";

/** A Discord failure with a user-facing message and the HTTP status our API should return. */
export class DiscordError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number,
  ) {
    super(message);
  }
}

export async function postToDiscord(webhookUrl: string, post: Omit<DiscordPost, "webhookUrl">): Promise<void> {
  const body = {
    username: "Release Kit",
    embeds: [buildEmbed(post)],
    // AI-written text must never ping @everyone, @here, users or roles.
    allowed_mentions: { parse: [] },
  };

  let res: Response;
  try {
    // ?wait=true makes Discord confirm the message was actually created.
    res = await fetch(`${webhookUrl}?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new DiscordError(timedOut ? "Discord took too long to respond. Please try again." : "Could not reach Discord. Please try again.", 502);
  }

  if (res.ok) return;

  const data = (await res.json().catch(() => null)) as { message?: string; retry_after?: number } | null;
  switch (res.status) {
    case 404:
      throw new DiscordError("Discord couldn't find this webhook. It may have been deleted; check the webhook URL in Settings.", 400);
    case 401:
    case 403:
      throw new DiscordError("Discord rejected the webhook (invalid token). Copy the webhook URL again from Discord.", 400);
    case 429: {
      const wait = Math.ceil(data?.retry_after ?? 5);
      throw new DiscordError(`Discord is rate limiting this webhook. Please wait ${wait}s and try again.`, 429);
    }
    case 400:
      // Discord's message here describes the payload problem; it never contains the webhook.
      throw new DiscordError(`Discord rejected the message${data?.message ? `: ${data.message}` : "."}`, 400);
    default:
      throw new DiscordError(`Discord returned an error (HTTP ${res.status}). Please try again.`, 502);
  }
}
