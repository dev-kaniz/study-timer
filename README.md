# FocusFlow Ultra v4.0

বাংলা-first focus timer and study workspace. FocusFlow helps students study in intentional sessions, keep a distraction-reduced workspace, and preserve progress offline.

## Current implementation

- Bengali-first responsive focus timer with 15/25/45/60 minute presets
- Focus and break modes with automatic 5-minute break after a completed focus session
- Pause, resume, reset, subject label and animated SVG progress ring
- Guest mode with localStorage persistence
- Supabase magic-link and Google OAuth sign-in UI
- Completed focus sessions saved to the isolated `ff_sessions` table for signed-in users
- Supabase PostgreSQL schema with row-level security, stats triggers and achievement definitions
- Installable PWA manifest and Workbox offline app-shell caching
- Authenticated YouTube Data API proxy with Zod validation and database-backed per-user rate limiting
- Vercel health endpoint and security headers

## Stack

React 18, TypeScript, Vite, Framer Motion, Lucide, Supabase Auth/Postgres/Realtime/Storage, Vercel Edge Functions, Workbox and Vitest.

## Repository and deployment

- GitHub: https://github.com/dev-kaniz/study-timer
- Development branch: `build/focusflow-v4`
- Vercel project: `focusflow-ultra`
- Supabase: existing connected project; FocusFlow tables use the `ff_` prefix to avoid touching StudyTube data.

## Local setup

Requires Node.js 22 and npm.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in the Supabase URL and publishable key.
3. Start: `npm run dev`
4. Build: `npm run build`
5. Tests: `npm test`

## Required server-only environment variables

- `YOUTUBE_API_KEY`: YouTube Data API v3 key, server-side only.
- `ALLOWED_ORIGIN`: comma-separated allowed origins.
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`: server-side public connection details.

Never expose service-role keys, Google OAuth client secrets, VAPID private keys or provider API keys in browser code or Git.

## Authentication setup

Email magic-link UI is available. Google OAuth requires a Google OAuth Client ID and Client Secret configured in Supabase Auth, plus the deployed callback URL in the Google OAuth client. The UI cannot activate the provider until those provider credentials are configured.

## Limitations

YouTube's embedded player controls and advertising are governed by YouTube. FocusFlow does not claim to block 100% of ads or bypass YouTube's platform restrictions. The current player integration is being expanded separately from the timer foundation.
