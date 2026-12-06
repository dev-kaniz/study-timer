# Monitoring

The first deployment uses Vercel build/runtime logs and Supabase project advisors. Sentry and PostHog are not yet configured because no DSN or project API key is available. Do not ship analytics until privacy consent and data minimization are configured. Track timer completion, API errors, auth errors, and sync failures without logging secrets or email contents.
