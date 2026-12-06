create or replace function private.ff_check_daily_achievements()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
declare cursor_day date; streak_count integer:=0;
begin
 cursor_day:=current_date;
 if not exists(select 1 from public.ff_daily_stats where user_id=new.user_id and stat_date=cursor_day and focus_seconds>0) then cursor_day:=cursor_day-1; end if;
 loop
  exit when not exists(select 1 from public.ff_daily_stats where user_id=new.user_id and stat_date=cursor_day and focus_seconds>0);
  streak_count:=streak_count+1;
  cursor_day:=cursor_day-1;
 end loop;
 if streak_count>=3 then insert into public.ff_achievements(user_id,achievement_code) values(new.user_id,'streak_3') on conflict do nothing; end if;
 if streak_count>=7 then insert into public.ff_achievements(user_id,achievement_code) values(new.user_id,'streak_7') on conflict do nothing; end if;
 return new;
end $$;
revoke all on function private.ff_check_daily_achievements() from public,anon,authenticated;
create trigger ff_daily_achievement_check after insert or update of focus_seconds on public.ff_daily_stats for each row execute function private.ff_check_daily_achievements();

create or replace function private.ff_check_playlist_achievement()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
begin
 if (select count(*) from public.ff_playlists where user_id=new.user_id)>=10 then
  insert into public.ff_achievements(user_id,achievement_code) values(new.user_id,'playlists_10') on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function private.ff_check_playlist_achievement() from public,anon,authenticated;
create trigger ff_playlist_achievement_check after insert on public.ff_playlists for each row execute function private.ff_check_playlist_achievement();

create or replace function private.ff_check_theme_achievement()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
begin
 if new.theme<>'nebula' or new.accent<>'#9b7cff' then
  insert into public.ff_achievements(user_id,achievement_code) values(new.user_id,'theme_artist') on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function private.ff_check_theme_achievement() from public,anon,authenticated;
create trigger ff_theme_achievement_check after update of theme,accent on public.ff_settings for each row execute function private.ff_check_theme_achievement();
