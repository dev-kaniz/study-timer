# FocusFlow Database Schema

All FocusFlow tables use the `ff_` prefix so the existing StudyTube tables in this shared Supabase project are not overwritten.

```mermaid
erDiagram
 auth_users ||--|| ff_profiles : owns
 auth_users ||--|| ff_settings : configures
 auth_users ||--o{ ff_sessions : records
 auth_users ||--o{ ff_playlists : saves
 ff_playlists ||--o{ ff_playlist_videos : contains
 ff_videos ||--o{ ff_playlist_videos : linked
 auth_users ||--o{ ff_videos : saves
 auth_users ||--o{ ff_queue_items : queues
 auth_users ||--o{ ff_favorites : favorites
 auth_users ||--o{ ff_daily_stats : aggregates
 auth_users ||--o{ ff_achievements : unlocks
 ff_achievement_catalog ||--o{ ff_achievements : defines
```

| Table | Purpose | RLS |
|---|---|---|
| ff_profiles | Account display name, avatar, locale | Owner only |
| ff_sessions | Focus/break session history | Owner only |
| ff_playlists | Saved/public playlist metadata | Owner writes; public rows readable |
| ff_videos | Cached video metadata | Owner only |
| ff_playlist_videos | Playlist ordering relation | Parent playlist owner |
| ff_queue_items | Personal playback queue | Owner only |
| ff_favorites | Saved videos | Owner only |
| ff_settings | Theme, goals, timer and notification settings | Owner only |
| ff_achievement_catalog | Public achievement definitions | Read-only public |
| ff_achievements | Unlocked user achievements | Owner read-only |
| ff_daily_stats | Daily focus aggregates | Owner read-only |

Indexes cover session chronology, queue ordering, and daily stats by user/date. Auth signup creates profile/settings rows. Completed focus sessions update daily totals and evaluate milestone achievements. Public playlist reads are limited to rows whose visibility is public; write operations remain owner-only. Storage uses owner-prefixed paths.

Policies use `TO authenticated` and `(select auth.uid()) = user_id`; UPDATE policies include both USING and WITH CHECK to prevent ownership reassignment. Service-role operations bypass RLS only server-side.
