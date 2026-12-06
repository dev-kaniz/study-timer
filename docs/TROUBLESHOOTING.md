# Troubleshooting

- **Magic link not received:** check Supabase Auth email provider and SMTP limits; confirm the redirect URL is allowlisted.
- **Google sign-in unavailable:** configure Google provider Client ID and Client Secret in Supabase Auth first.
- **Cloud session not saved:** confirm the user is authenticated and RLS is enabled; check Supabase logs.
- **YouTube API errors:** verify server-side API key, quota, and allowed API restrictions.
- **PWA not installable:** use HTTPS, verify the generated manifest and service worker, and check icon requirements.
- **Build errors:** inspect the Vercel build log for the latest commit and run npm run build in a Node 22 environment.
