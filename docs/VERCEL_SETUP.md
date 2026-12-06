# Vercel Setup

1. Vercel project `focusflow-ultra` is linked to `dev-kaniz/study-timer`.
2. Framework is Vite, output directory is `dist`, serverless region is Mumbai (`bom1`).
3. Supabase URL and publishable key are encrypted Vercel environment variables for production, preview and development.
4. Preview deployments use the `build/focusflow-v4` branch during development. Production will use `main` after verification.
5. The Vercel default domain is `focusflow-ultra-studytube.vercel.app`.
6. Deployment protection is disabled so the public app can be visited. Do not add secrets to Git.
7. Re-deploy after changing environment variables.

Build: `npm run build`. Install: `npm install --no-audit --no-fund`.
