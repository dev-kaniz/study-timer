# Threat Model

## Protected assets

User session history, profiles, settings, playlists, favorites, queue state, auth tokens, YouTube API credentials and push subscription keys.

## Main threats and controls

- Cross-user data access: RLS and ownership predicates on every user-owned table.
- Credential theft: publishable key in client only; provider secrets stay server-side.
- API abuse: JWT verification, schema validation and atomic per-user rate limits.
- CSRF/CORS: explicit origin allowlist and no wildcard credentialed CORS.
- Stored XSS: render user content as text; do not inject HTML.
- Supply chain: pinned dependency versions, Dependabot and CodeQL.
- Account deletion: server-side cascade and storage cleanup must be verified before production launch.

## Known configuration gaps

Google OAuth provider credentials, push VAPID delivery credentials, Sentry DSN and PostHog project key are not yet configured. Do not advertise these integrations as active until verified.
