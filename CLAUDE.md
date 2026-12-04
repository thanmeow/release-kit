# Rules for this project

## Git and deployment: ALWAYS ask first
- NEVER run any git command that changes state (git init, add, commit, push, pull, merge, rebase, reset, checkout, branch, stash, tag) without asking me and getting an explicit "yes" first.
- Read-only git commands (git status, git diff, git log) are fine.
- NEVER create a GitHub repo, push code, or deploy to Vercel unless I ask.
- NEVER install global packages (npm -g) or change system settings without asking.

## Secrets
- API keys and webhook URLs live only in `.env.local`. Never print, log, read out, or hard-code their values.
- Make sure `.env.local` is in `.gitignore`. Keep `.env.example` up to date with variable NAMES only.
- Secrets are only used server-side (API routes). Never expose them to the browser (no NEXT_PUBLIC_ prefix on secrets).

## How to work
- Work in the phases I give you. At the end of each phase: run `npm run lint` and `npm run build`, fix errors, then STOP and give me a short summary of what you built, which files matter, and how it works in plain English, so I can explain it in an interview. Wait for me to say "continue".
- Keep code simple and readable. Prefer small components and clear names over clever abstractions. Add short comments where logic is non-obvious.
- Don't guess library APIs or model names. If unsure, check the installed package's types or docs.

## Stack
Next.js (App Router) + TypeScript + Tailwind CSS, Google Gemini via `@google/genai`, zod for validation, localStorage for history, Discord webhooks, deployed on Vercel.