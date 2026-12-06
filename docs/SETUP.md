# FocusFlow Ultra Setup

## Local development

- Node.js 22
- npm install
- Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in a local `.env` file.
- npm run dev

## Production

GitHub repository: `dev-kaniz/study-timer`.
Vercel project: `focusflow-ultra`.
Supabase project: existing `studytube` project, with isolated `ff_` tables.

No developer needs to run SQL manually; migrations are applied through the connected Supabase integration and tracked in `supabase/migrations`.
