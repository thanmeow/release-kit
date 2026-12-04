// Discord helpers used by BOTH the browser (preview, settings validation) and
// the server (/api/discord). No secrets in here.
import { z } from "zod";

/**
 * Only real Discord webhook URLs are accepted, so /api/discord can't be abused
 * to send requests to arbitrary servers (SSRF). Format:
 * https://discord.com/api/webhooks/<numeric id>/<token>  (or discordapp.com)
 */
export const DISCORD_WEBHOOK_RE = /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d{5,30}\/[A-Za-z0-9_-]{20,200}$/;

export const isDiscordWebhookUrl = (url: string) => DISCORD_WEBHOOK_RE.test(url.trim());

/** Show a webhook without its secret token, e.g. https://discord.com/api/webhooks/1234…/•••• */
export function maskWebhook(url: string): string {
  const match = url.trim().match(/^(https:\/\/[^/]+\/api\/webhooks\/)(\d{4})\d*\//);
  return match ? `${match[1]}${match[2]}…/••••` : "••••";
}

const httpUrl = z.url({ protocol: /^https?$/, error: "Must be an http(s) link" }).max(2000);

export const DiscordPostSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(256),
  announcement: z.string().trim().min(1, "The announcement is empty").max(2000),
  url: httpUrl.optional(),
  imageUrl: httpUrl.optional(),
  hashtags: z.array(z.string().max(60)).max(15).default([]),
  // Optional: the user's own webhook from Settings. Falls back to DISCORD_WEBHOOK_URL.
  webhookUrl: z
    .string()
    .trim()
    .refine(isDiscordWebhookUrl, "Only Discord webhook URLs (https://discord.com/api/webhooks/…) are allowed")
    .optional(),
});
export type DiscordPost = z.infer<typeof DiscordPostSchema>;

/** Brand accent for the embed's left bar (amber-500). */
export const EMBED_COLOR = 0xf59e0b;
export const EMBED_FOOTER = "Posted with Release Kit";

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The Discord embed, built the same way for the preview and the real post. Respects Discord's size limits. */
export function buildEmbed(post: Omit<DiscordPost, "webhookUrl">, timestamp = new Date().toISOString()) {
  return {
    title: truncate(post.title, 256),
    description: truncate(post.announcement, 4096),
    url: post.url,
    color: EMBED_COLOR,
    thumbnail: post.imageUrl ? { url: post.imageUrl } : undefined,
    fields: post.hashtags.length ? [{ name: "Hashtags", value: truncate(post.hashtags.join(" "), 1024) }] : undefined,
    footer: { text: EMBED_FOOTER },
    timestamp,
  };
}
export type DiscordEmbed = ReturnType<typeof buildEmbed>;
