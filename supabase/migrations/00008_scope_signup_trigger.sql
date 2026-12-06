create or replace function private.ff_handle_new_user()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
begin
 if coalesce(new.raw_user_meta_data->>'app','') = 'focusflow' then
   insert into public.ff_profiles(id,display_name,avatar_url)
   values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',''),new.raw_user_meta_data->>'avatar_url')
   on conflict(id) do nothing;
   insert into public.ff_settings(user_id) values(new.id) on conflict(user_id) do nothing;
 end if;
 return new;
end;
$$;