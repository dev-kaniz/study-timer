# Security Policy

Report vulnerabilities privately to the repository owner. Do not publish exploit details before a fix is available.

- Never commit Supabase service-role keys, Google client secrets, VAPID private keys or YouTube API keys.
- Keep RLS enabled on every user-owned table.
- Validate all server inputs and verify JWTs server-side.
- Do not rely on user-editable metadata for authorization.
- Use secure, owner-scoped Storage paths.
- Rotate any credential accidentally committed to Git.
