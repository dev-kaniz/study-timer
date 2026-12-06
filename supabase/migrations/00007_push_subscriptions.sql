create table if not exists public.ff_push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 p256dh text not null,
 auth text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists ff_push_subscriptions_user_idx on public.ff_push_subscriptions(user_id);
alter table public.ff_push_subscriptions enable row level security;
create policy ff_push_subscriptions_owner_select on public.ff_push_subscriptions for select to authenticated using((select auth.uid())=user_id);
create policy ff_push_subscriptions_owner_insert on public.ff_push_subscriptions for insert to authenticated with check((select auth.uid())=user_id);
create policy ff_push_subscriptions_owner_update on public.ff_push_subscriptions for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy ff_push_subscriptions_owner_delete on public.ff_push_subscriptions for delete to authenticated using((select auth.uid())=user_id);
grant select,insert,update,delete on public.ff_push_subscriptions to authenticated;