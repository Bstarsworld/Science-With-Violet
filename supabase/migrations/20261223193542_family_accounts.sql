-- Family accounts for Science with Violet. A parent signs in; each child is a "player" with a word-list nickname.
-- Nothing a child types is ever stored here.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.families (
  id uuid primary key references auth.users (id) on delete cascade,
  consent_version int not null check (consent_version between 1 and 1000),
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  family uuid not null references public.families (id) on delete cascade,
  nick_a smallint not null check (nick_a between 0 and 499), -- positions in the game's word lists, never typed words
  nick_n smallint not null check (nick_n between 0 and 499),
  icon smallint not null default 0 check (icon between 0 and 49),
  created_at timestamptz not null default now()
);
create index players_family on public.players (family);

create table public.saves (
  player uuid not null references public.players (id) on delete cascade,
  key text not null check (key ~ '^swv-((progress|space|labs|bots|biz|fishing|ocean|park|passport|cities|coloring)-v1|act-[a-z0-9-]{1,30})$'),
  value jsonb not null check (octet_length(value::text) <= 400000),
  rev bigint not null default 1,
  updated_at timestamptz not null default now(),
  primary key (player, key)
);

alter table public.families enable row level security;
alter table public.players enable row level security;
alter table public.saves enable row level security;

revoke all on public.families, public.players, public.saves from anon, authenticated;
grant select on public.families, public.players, public.saves to authenticated;
grant insert (id, consent_version), update (consent_version) on public.families to authenticated;
grant insert (family, nick_a, nick_n, icon), update (nick_a, nick_n, icon), delete on public.players to authenticated;
grant insert (player, key, value), update (value) on public.saves to authenticated;

create policy "own family: read" on public.families for select to authenticated using (id = (select auth.uid()));
create policy "own family: create" on public.families for insert to authenticated with check (id = (select auth.uid()));
create policy "own family: update" on public.families for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own players: read" on public.players for select to authenticated using (family = (select auth.uid()));
create policy "own players: create" on public.players for insert to authenticated with check (family = (select auth.uid()));
create policy "own players: update" on public.players for update to authenticated using (family = (select auth.uid())) with check (family = (select auth.uid()));
create policy "own players: delete" on public.players for delete to authenticated using (family = (select auth.uid()));

create policy "own saves: read" on public.saves for select to authenticated using (exists (select 1 from public.players p where p.id = player and p.family = (select auth.uid())));
create policy "own saves: create" on public.saves for insert to authenticated with check (exists (select 1 from public.players p where p.id = player and p.family = (select auth.uid())));
create policy "own saves: update" on public.saves for update to authenticated using (exists (select 1 from public.players p where p.id = player and p.family = (select auth.uid()))) with check (exists (select 1 from public.players p where p.id = player and p.family = (select auth.uid())));

-- at most 6 children per family
create function private.player_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.families where id = new.family for update; -- one at a time
  if (select count(*) from public.players where family = new.family) >= 6 then raise exception 'too many players' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger player_limit before insert on public.players for each row execute function private.player_limit();

-- every write: drop the scientist's typed name, count the version up, and cap how many saves a player can have
create function private.clean_save() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.key = 'swv-progress-v1' then new.value := new.value #- '{look,name}'; end if;
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.rev := old.rev + 1;
  else
    new.rev := 1;
    if (select count(*) from public.saves where player = new.player) >= 64 then raise exception 'too many saves' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
create trigger clean_save before insert or update on public.saves for each row execute function private.clean_save();

-- a new or changed permission always gets a fresh time from the server
create function private.stamp_consent() returns trigger language plpgsql security definer set search_path = '' as $$
begin new.consented_at := now(); return new; end $$;
create trigger stamp_consent before update of consent_version on public.families for each row execute function private.stamp_consent();

-- Save one thing, but only if nobody saved a newer one first. Returns the new version, or -1 for "someone else got there first".
create function public.save_push(p_player uuid, p_key text, p_value jsonb, p_base bigint) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare r bigint;
begin
  if p_base = 0 then
    insert into public.saves (player, key, value) values (p_player, p_key, coalesce(p_value, 'null'::jsonb)) on conflict (player, key) do nothing returning rev into r;
  else
    update public.saves set value = coalesce(p_value, 'null'::jsonb) where player = p_player and key = p_key and rev = p_base returning rev into r;
  end if;
  return coalesce(r, -1);
end $$;
revoke all on function public.save_push(uuid, text, jsonb, bigint) from public, anon;
grant execute on function public.save_push(uuid, text, jsonb, bigint) to authenticated;

-- "we're still playing": keeps the family from being cleaned up as unused
create function public.family_seen() returns void language sql security definer set search_path = '' as $$
  update public.families set seen_at = now() where id = auth.uid() and seen_at < now() - interval '12 hours';
$$;
revoke all on function public.family_seen() from public, anon;
grant execute on function public.family_seen() to authenticated;

-- a parent deletes everything: the sign-in, the family, every player and every save (the rest goes by cascade)
create function public.delete_my_family() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_family() from public, anon;
grant execute on function public.delete_my_family() to authenticated;

-- nightly clean-up: families unused for 12 months, and sign-ins that never got a parent's permission within 7 days
create extension if not exists pg_cron;
create function private.clean_up() returns void language sql security definer set search_path = '' as $$
  delete from auth.users u where exists (select 1 from public.families f where f.id = u.id and f.seen_at < now() - interval '12 months');
  delete from auth.users u where u.created_at < now() - interval '7 days' and not exists (select 1 from public.families f where f.id = u.id);
$$;
revoke all on all functions in schema private from public, anon, authenticated;
select cron.schedule('family-clean-up', '17 8 * * *', 'select private.clean_up()');
