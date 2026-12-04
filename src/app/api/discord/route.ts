import { connection, NextResponse } from "next/server";
import { DiscordError, postToDiscord } from "@/lib/discord";
import { DiscordPostSchema, isDiscordWebhookUrl } from "@/lib/discord-shared";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

function error(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

// GET /api/discord -> { serverWebhookConfigured: boolean }
// Lets the UI say whether a default webhook exists. Never returns the URL itself.
export async function GET() {
  await connection(); // read env at request time, not at build time
  return NextResponse.json({ serverWebhookConfigured: Boolean(process.env.DISCORD_WEBHOOK_URL?.trim()) });
}

// POST /api/discord -> posts a rich embed to a Discord webhook.
// Webhook: the user's own (body.webhookUrl, from Settings) or DISCORD_WEBHOOK_URL.
export async function POST(request: Request) {
  // Stricter than /api/generate: posting is visible to other people.
  const retryAfter = checkRateLimit(`discord:${getClientIp(request)}`, 5);
  if (retryAfter > 0) {
    return error(`Too many posts. Please wait ${retryAfter}s and try again.`, 429, { "Retry-After": String(retryAfter) });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Request body must be valid JSON.", 400);
  }
  const parsed = DiscordPostSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return error(`Invalid ${first?.path.join(".") || "input"}: ${first?.message ?? "check your input"}`, 400);
  }
  const { webhookUrl: userWebhook, ...post } = parsed.data;

  const serverWebhook = process.env.DISCORD_WEBHOOK_URL?.trim();
  const webhookUrl = userWebhook || serverWebhook;
  if (!webhookUrl) {
    return error("No Discord webhook is set up. Add your webhook URL in Settings.", 400);
  }
  // The env value is checked too, so a typo can't send requests somewhere else.
  if (!isDiscordWebhookUrl(webhookUrl)) {
    return error("The server's DISCORD_WEBHOOK_URL is not a valid Discord webhook URL.", 500);
  }

  try {
    await postToDiscord(webhookUrl, post);
    return NextResponse.json({ ok: true, usedCustomWebhook: Boolean(userWebhook) });
  } catch (err) {
    if (err instanceof DiscordError) return error(err.message, err.httpStatus);
    // Log only the error type: never the webhook URL.
    console.error("Unexpected /api/discord error:", err instanceof Error ? err.name : "unknown");
    return error("Something went wrong while posting to Discord.", 500);
  }
}
