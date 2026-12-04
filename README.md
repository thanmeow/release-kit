# Release Kit

Release Kit is a web app for AI film and music studios. You describe a song, short film, music video or trailer, and it generates the copy you need to release it on YouTube and social media. It then turns that into a shareable release page and can post the announcement to Discord.

## Live demo

https://release-kit-nine.vercel.app

## Features

- Generation with Google Gemini: 5 YouTube titles, a full description, hashtags, YouTube tags, a Shorts title and caption, an Instagram Reels caption, thumbnail text and an announcement message
- Output in English, Hindi, Telugu or Hinglish, with tone presets and optional artist, credits and audience
- Falls back to other Gemini models when the main model is overloaded or times out
- Copy any section or everything at once, regenerate a single section, and edit sections inline
- Export to Markdown or JSON
- History of past generations saved in the browser (localStorage), with reopen and delete
- Shareable release page with cover art, an embedded YouTube, Spotify or SoundCloud player, credits, up to 5 links, hashtags and Open Graph tags for link previews
- Post a rich embed to Discord through a webhook, with a preview and a confirm step
- Demo mode: without a Gemini API key the app returns sample output, so every feature can be tried

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Google Gemini (`@google/genai`), zod, lz-string, Discord webhooks, Vercel.

## Run locally

Requires Node.js 20.9 or newer.

```bash
git clone https://github.com/thanmeow/release-kit.git
cd release-kit
npm install
cp .env.example .env.local
npm run dev
```

Then open http://localhost:3000. All environment variables are optional; with none set, the app runs in demo mode.

## Environment variables

Set these in `.env.local`. They are only read on the server.

| Variable | Required | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Google Gemini API key. If empty, the app runs in demo mode with sample output. |
| `GEMINI_MODEL` | No | Gemini model to use. Default: `gemini-3.5-flash-lite`. |
| `GEMINI_FALLBACK_MODELS` | No | Comma-separated models to try if the main model is overloaded or times out. Default: `gemini-3.6-flash,gemini-3.1-flash-lite`. Set to `none` to turn fallback off. |
| `DISCORD_WEBHOOK_URL` | No | Default Discord webhook for posting. Users can also save their own webhook in the app's Settings. |

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the development server. |
| `npm run build` | Builds the app for production. |
| `npm run start` | Runs the production build. |
| `npm run lint` | Checks the code with ESLint. |

## Deploy

1. Import the GitHub repository as a new project on Vercel.
2. In the project's Settings, under Environment Variables, add `GEMINI_API_KEY` and, if you want them, the other variables above.
3. Deploy. Redeploy after changing environment variables.

## How it works

- `POST /api/generate` validates the form with zod and rate-limits by IP. It asks Gemini for JSON that matches a schema built from the same zod schema, then validates the reply. If the request includes a `section` field, it regenerates only that section.
- `POST /api/discord` checks that the webhook is a `https://discord.com/api/webhooks/...` (or `discordapp.com`) URL. It then sends an embed with mentions disabled. `GET /api/discord` only reports whether a default webhook is configured.
- Release pages need no database. The page data is turned into JSON, compressed with lz-string and stored in the link itself (`/release?d=...`).
- When someone opens a release link, the server decodes and validates the data before showing the page. Broken or tampered links show an error page.
