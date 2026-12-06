create table if not exists private.ff_api_rate_limits(
 user_id uuid not null references auth.users(id) on delete cascade,
 bucket text not null,
 window_id bigint not null,
 hits integer not null default 0 check(hits>=0),
 primary key(user_id,bucket,window_id)
);
alter table private.ff_api_rate_limits enable row level security;
revoke all on private.ff_api_rate_limits from anon,authenticated,public;
create or replace function public.ff_consume_rate_limit(p_bucket text,p_limit integer,p_window_seconds integer)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,private
as $$
declare uid uuid:=auth.uid(); wid bigint; new_hits integer;
begin
 if uid is null then raise exception 'authentication required' using errcode='28000'; end if;
 if p_bucket not in ('youtube','session_start','session_end','export','delete_account') then raise exception 'invalid rate bucket'; end if;
 if p_limit<1 or p_limit>100 or p_window_seconds<1 or p_window_seconds>3600 then raise exception 'invalid rate configuration'; end if;
 wid:=floor(extract(epoch from clock_timestamp())/p_window_seconds)::bigint;
 insert into private.ff_api_rate_limits(user_id,bucket,window_id,hits) values(uid,p_bucket,wid,1)
 on conflict(user_id,bucket,window_id) do update set hits=private.ff_api_rate_limits.hits+1
 where private.ff_api_rate_limits.hits<p_limit
 returning hits into new_hits;
 return new_hits is not null;
end $$;
revoke all on function public.ff_consume_rate_limit(text,integer,integer) from public,anon;
grant execute on function public.ff_consume_rate_limit(text,integer,integer) to authenticated;
