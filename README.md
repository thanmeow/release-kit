# Release Kit

Release Kit turns a song or short film idea into everything an AI film & music studio needs to release it: YouTube titles and description, hashtags, tags, Shorts and Reels captions and thumbnail text. It then turns that into a shareable release page and posts the announcement to Discord.

**Live demo:** _[add your Vercel link here]_ · **Screen recording:** _[add your video link here]_

> No API key? It still works. Without `GEMINI_API_KEY` the app runs in **demo mode** with realistic sample output, so anyone can clone it and try every feature.

## Screenshots

| Generator | Release page | Discord post |
| --- | --- | --- |
| _[screenshot]_ | _[screenshot]_ | _[screenshot]_ |

## Features

**Generate a release kit (Google Gemini)**
- Input: topic, type (Song / Short film / Music video / Trailer), genre, tone preset, output language (English, Hindi, Telugu, Hinglish), plus optional artist, credits and audience
- Output: 5 YouTube titles, a full description (hook, about, credits, links, call to action), 10–15 hashtags, YouTube tags, a Shorts title and caption, an Instagram Reels caption, 4 thumbnail texts and a Discord/social announcement
- Structured JSON output from Gemini, validated with zod. The description is assembled in code, so its sections and line breaks are always consistent, and your own credits are used word for word
- Title character counts (amber above 60, red above YouTube's 100 limit)
- **Resilient:** retries, then falls back to other free-tier models when Gemini is overloaded. If everything is busy, you get "Try again" or "Show demo output" instead of a dead end
- Shows which model answered ("Generated with gemini-…")

**Work with the results**
- Copy any section or everything at once
- Regenerate a single section (e.g. just the titles) without touching the rest
- Edit any section inline before copying or exporting
- History of past generations in localStorage: reopen or delete them
- Export to Markdown or JSON

**Shareable release page** (`/release`)
- Cover art, an embedded YouTube / Spotify / SoundCloud player, title, description, credits, up to 5 link buttons and hashtags
- **No database:** the release data is compressed (lz-string) into the URL, so the link works for anyone
- Open Graph / Twitter tags, so the link previews nicely in Discord, WhatsApp, X, etc.
- Links are validated on every visit; broken or tampered links show a friendly error

**Post to Discord**
- Rich embed with title, announcement, link, cover thumbnail, hashtags, an accent colour and the footer "Posted with Release Kit"
- Live preview of the message, a confirm step, and protection against double posting
- Uses the server's `DISCORD_WEBHOOK_URL`, or your own webhook from Settings (stored only in your browser)

**Quality**
- Dark, cinematic, responsive design; keyboard and screen-reader friendly (labels, focus states, skip link, reduced-motion support, AA contrast)
- Secrets stay on the server: API routes only, never `NEXT_PUBLIC_`
- Per-IP rate limits on the API routes; webhook URLs are checked so only `https://discord.com/api/webhooks/…` is accepted; AI text can't ping `@everyone`

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Route Handlers, Cache Components) + React 19 + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [Google Gemini](https://ai.google.dev) via [`@google/genai`](https://www.npmjs.com/package/@google/genai) (structured JSON output)
- [zod](https://zod.dev) for validating input, AI output, saved history and shared links
- [lz-string](https://github.com/pieroxy/lz-string) for compressing release pages into URLs
- localStorage for history and settings · Discord webhooks · deployed on [Vercel](https://vercel.com)

## Run it locally

Requires Node.js 20.9 or newer.

```bash
git clone <your-repo-url> release-kit
cd release-kit
npm install
cp .env.example .env.local   # then add your keys (optional, see below)
npm run dev
```

Open <http://localhost:3000>. Click **✨ Try an example** to fill the form with a sample project.

**Demo mode:** leave `GEMINI_API_KEY` empty and the app returns realistic sample data (with a "Demo mode" badge). Everything else (editing, history, export, release pages) works the same.

### Environment variables

| Variable | Required | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` | No (demo mode without it) | Your Google Gemini API key |
| `GEMINI_MODEL` | No | Model to use. Default: `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODELS` | No | Comma-separated models to try when the main one is overloaded. Default: `gemini-3.6-flash,gemini-3.1-flash-lite`. Set to `none` to disable |
| `DISCORD_WEBHOOK_URL` | No | Default Discord webhook for "Post to Discord". Users can also add their own in Settings |

All of these are read only on the server. Never commit `.env.local` (it's in `.gitignore`).

### Get a Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key** and copy it.
3. Paste it into `.env.local` as `GEMINI_API_KEY=...` and restart `npm run dev`.

The free tier is enough for this app. If you see "quota reached", wait a minute; if you see "overloaded", the app already tries fallback models for you.

### Get a Discord webhook URL

1. In Discord, open **Server Settings → Integrations → Webhooks** (you need the *Manage Webhooks* permission).
2. Click **New Webhook**, choose the channel, then **Copy Webhook URL**.
3. Either put it in `.env.local` as `DISCORD_WEBHOOK_URL=...` (the default for everyone using your deployment) or paste it into the app's **Settings** (just for your browser).

Treat the webhook URL like a password: anyone who has it can post to that channel.

## Deploy on Vercel

1. Push the project to a GitHub repository.
2. In [Vercel](https://vercel.com/new), click **Add New → Project** and import the repository (the Next.js settings are detected automatically).
3. Under **Settings → Environment Variables**, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `DISCORD_WEBHOOK_URL`).
4. Click **Deploy**. After changing environment variables later, redeploy for them to take effect.

Release page links use your deployment's domain, so share links created on the live site (links made on `localhost` only work on your computer).

## How it works (short version)

- `POST /api/generate`: validates the form with zod, applies a per-IP rate limit, then asks Gemini for JSON matching a schema generated from the same zod schema. The response is validated again before it reaches the UI. With `section` in the body, it regenerates only that section.
- `/release?d=…`: the release data is JSON → lz-string → URL. The page decodes and validates it on the server and renders it with Open Graph metadata.
- `POST /api/discord`: validates the post and the webhook URL, then sends a Discord embed with mentions disabled.

Key files: `src/lib/gemini.ts` (AI + fallback), `src/lib/kit.ts` (assembling the output), `src/lib/release.ts` (release links), `src/lib/discord.ts` (Discord), `src/hooks/useReleaseKit.ts` (app state).

## What I'd add next

- _[your idea]_
- _[your idea]_
- _[your idea]_
