-- Run in the project's Supabase SQL Editor. Set the single owner separately
-- with the verified auth.users UUID (see final comment). No ID in source control.
begin;
create schema if not exists think_private;
revoke all on schema think_private from public, anon, authenticated;
create table if not exists think_private.creator (
  singleton boolean primary key default true check(singleton),
  account uuid not null unique references auth.users(id) on delete cascade
);
create table if not exists think_private.views (
  account uuid not null references auth.users(id) on delete cascade,
  visited timestamptz not null default now(),
  page text not null, lang text not null, zone text not null, device text not null
);
alter table think_private.creator enable row level security;
alter table think_private.views enable row level security;
revoke all on all tables in schema think_private from public,anon,authenticated;
create index if not exists views_recent on think_private.views(visited desc);
create index if not exists views_user on think_private.views(account,visited desc);
create or replace function public.ts_owner() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from think_private.creator where account=auth.uid())
$$;
create or replace function public.ts_record(p text,l text,z text,d text) returns void
language plpgsql security definer set search_path='' as $$
declare who uuid := auth.uid();
begin
  if who is null or not exists(select 1 from auth.users where id=who and email_confirmed_at is not null)
    or p !~ '^/(live|compare|parier|probabilites(/[0-9]{1,12})?|myside|conseils|sources|plus|ai|competition/[A-Za-z0-9]{1,12}|(player|club|match)/[0-9]{1,12})?$'
    or l not in ('fr','en','es') or d not in ('Mobile','Desktop','Tablet')
    or z !~ '^[a-zA-Z0-9_+/-]{1,64}$' then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(who::text));
  if exists(select 1 from think_private.views where account=who and visited>now()-interval '2 seconds' and page=p)
    or (select count(*) from think_private.views where account=who and visited>now()-interval '1 minute')>=60 then return; end if;
  delete from think_private.views where visited<now()-interval '30 days';
  insert into think_private.views(account,page,lang,zone,device) values(who,p,l,z,d);
end $$;
create or replace function public.ts_forget() returns void
language sql security definer set search_path='' as $$
  delete from think_private.views where account=auth.uid()
$$;
create or replace function public.ts_activity(days integer) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not public.ts_owner() then raise insufficient_privilege; end if;
  return (select coalesce(jsonb_agg(x order by x.visited desc),'[]'::jsonb) from (
    select v.visited,v.page,v.lang,v.zone,v.device,u.email,v.account
    from think_private.views v join auth.users u on u.id=v.account
    where v.visited >= now()-make_interval(days=>least(30,greatest(1,days)))
    order by v.visited desc limit 5000
  ) x);
end $$;
revoke all on function public.ts_owner(),public.ts_record(text,text,text,text),public.ts_forget(),public.ts_activity(integer) from public,anon;
grant execute on function public.ts_owner(),public.ts_record(text,text,text,text),public.ts_forget(),public.ts_activity(integer) to authenticated;
commit;
-- Execute separately after replacing the placeholder, once only:
-- insert into think_private.creator(account) values ('YOUR-SUPABASE-UUID');
