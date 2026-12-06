# Supabase Setup

FocusFlow currently uses the already connected Supabase project in Mumbai. To protect the existing StudyTube app, all new FocusFlow tables, storage buckets, and functions are namespaced with `ff_` or `ff-`.

The migrations have been applied and verified. Eleven FocusFlow tables have RLS enabled. The browser uses only the publishable key. Service-role credentials must stay in server-side secret storage.

Email magic-link UI is implemented. Google OAuth still requires an OAuth Client ID and Client Secret configured in Supabase Auth; these credentials are not available through the connected Supabase tools. Do not paste secrets into GitHub or public chat.
