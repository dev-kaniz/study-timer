# Vercel Environment Variables

| Variable | Scope | Purpose |
|---|---|---|
| VITE_SUPABASE_URL | Public build | Supabase project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | Public build | Supabase publishable key; protected by RLS |
| SUPABASE_URL | Server | Supabase API URL for Edge functions |
| SUPABASE_PUBLISHABLE_KEY | Server | Supabase API key for JWT verification and RPC |
| YOUTUBE_API_KEY | Server secret | YouTube Data API v3; never expose to browser |
| ALLOWED_ORIGIN | Server | Comma-separated CORS origin allowlist |

Do not store service-role keys or private signing keys in VITE_ variables. Secrets must be encrypted/sensitive in Vercel settings.
