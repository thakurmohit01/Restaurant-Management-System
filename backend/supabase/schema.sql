create schema if not exists kesari_private;
revoke all on schema kesari_private from public;

create table if not exists kesari_private.visits (
  id integer generated always as identity primary key,
  data jsonb not null,
  revision integer not null default 0
);
create unique index if not exists one_open_visit
  on kesari_private.visits ((data->>'table')) where data->>'end' is null;

create table if not exists kesari_private.settings (
  singleton boolean primary key default true check(singleton),
  first_month text not null
);

alter table kesari_private.visits enable row level security;
alter table kesari_private.settings enable row level security;
revoke all on all tables in schema kesari_private from public;

alter table kesari_private.settings add column if not exists menu jsonb;
alter table kesari_private.settings add column if not exists menu_revision integer not null default 1;
alter table kesari_private.settings add column if not exists tables integer;

create table if not exists kesari_private.photos (
  id text primary key,
  jpeg bytea not null
);
alter table kesari_private.photos enable row level security;
revoke all on kesari_private.photos from public;

-- SECURITY DEFINER RPC functions in public (service_role only) used by both
-- @supabase/supabase-js (cloud) and PGlite (local preview / tests).
create or replace function public.kesari_init(p_first_month text, p_default_menu jsonb)
returns text
language plpgsql
security definer
set search_path = kesari_private, pg_catalog
as $$
declare
  v_first_month text;
begin
  insert into kesari_private.settings(first_month)
  values (p_first_month)
  on conflict do nothing;

  update kesari_private.settings
  set menu = p_default_menu
  where menu is null;

  select first_month into v_first_month
  from kesari_private.settings
  limit 1;

  return v_first_month;
end;
$$;

create or replace function public.kesari_list_visits()
returns table(id integer, data jsonb, revision integer)
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  select v.id, v.data, v.revision
  from kesari_private.visits v
  order by v.id desc;
$$;

create or replace function public.kesari_active_visit(p_table text)
returns table(id integer, data jsonb, revision integer)
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  select v.id, v.data, v.revision
  from kesari_private.visits v
  where v.data->>'table' = p_table
    and v.data->>'end' is null
  limit 1;
$$;

create or replace function public.kesari_save_visit(
  p_id integer,
  p_data jsonb,
  p_revision integer,
  p_menu_revision integer
)
returns table(id integer, revision integer)
language plpgsql
security definer
set search_path = kesari_private, pg_catalog
as $$
#variable_conflict use_column
begin
  if p_id is null then
    return query
      insert into kesari_private.visits(data)
      values (p_data)
      returning id, revision;
  else
    return query
      update kesari_private.visits
      set data = p_data, revision = revision + 1
      where id = p_id
        and revision = p_revision
        and (
          p_menu_revision is null
          or p_menu_revision = (select s.menu_revision from kesari_private.settings s limit 1)
        )
      returning id, revision;
  end if;
end;
$$;

create or replace function public.kesari_get_menu()
returns table(menu jsonb, revision integer)
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  select s.menu, s.menu_revision as revision
  from kesari_private.settings s
  limit 1;
$$;

create or replace function public.kesari_update_menu(p_menu jsonb, p_revision integer)
returns table(menu jsonb, revision integer)
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  update kesari_private.settings s
  set menu = p_menu, menu_revision = s.menu_revision + 1
  where s.menu_revision = p_revision
  returning s.menu, s.menu_revision as revision;
$$;

create or replace function public.kesari_store_photo(p_id text, p_base64 text)
returns text
language plpgsql
security definer
set search_path = kesari_private, pg_catalog
as $$
begin
  insert into kesari_private.photos(id, jpeg)
  values (p_id, decode(p_base64, 'base64'))
  on conflict do nothing;
  return p_id;
end;
$$;

create or replace function public.kesari_get_photo(p_id text)
returns text
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  select translate(encode(p.jpeg, 'base64'), E'\n', '')
  from kesari_private.photos p
  where p.id = p_id
  limit 1;
$$;

create or replace function public.kesari_get_tables()
returns integer
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  select s.tables
  from kesari_private.settings s
  limit 1;
$$;

create or replace function public.kesari_set_tables(p_tables integer)
returns integer
language sql
security definer
set search_path = kesari_private, pg_catalog
as $$
  update kesari_private.settings
  set tables = p_tables
  where singleton = true
  returning tables;
$$;

revoke all on function public.kesari_init(text, jsonb) from public;
revoke all on function public.kesari_list_visits() from public;
revoke all on function public.kesari_active_visit(text) from public;
revoke all on function public.kesari_save_visit(integer, jsonb, integer, integer) from public;
revoke all on function public.kesari_get_menu() from public;
revoke all on function public.kesari_update_menu(jsonb, integer) from public;
revoke all on function public.kesari_store_photo(text, text) from public;
revoke all on function public.kesari_get_photo(text) from public;
revoke all on function public.kesari_get_tables() from public;
revoke all on function public.kesari_set_tables(integer) from public;

do $$
declare
  fn text;
  fns text[] := array[
    'public.kesari_init(text, jsonb)',
    'public.kesari_list_visits()',
    'public.kesari_active_visit(text)',
    'public.kesari_save_visit(integer, jsonb, integer, integer)',
    'public.kesari_get_menu()',
    'public.kesari_update_menu(jsonb, integer)',
    'public.kesari_store_photo(text, text)',
    'public.kesari_get_photo(text)',
    'public.kesari_get_tables()',
    'public.kesari_set_tables(integer)'
  ];
begin
  foreach fn in array fns loop
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute 'revoke all on function ' || fn || ' from anon';
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute 'revoke all on function ' || fn || ' from authenticated';
    end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute 'grant execute on function ' || fn || ' to service_role';
    end if;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
