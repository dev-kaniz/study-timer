# Deployment

The Vercel project `focusflow-ultra` is linked to `dev-kaniz/study-timer`. Development happens on `build/focusflow-v4`; production is not switched until preview build and smoke tests pass. GitHub Actions runs build and tests. Supabase migrations are tracked in `supabase/migrations` and were applied through the connected project integration. Never place service-role keys or provider secrets in Git.
