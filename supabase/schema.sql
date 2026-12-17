-- LuxLab: Real player registry and leaderboard schema for Supabase PostgreSQL
-- Apply once in Supabase Dashboard -> SQL Editor (idempotent script)

create table if not exists public.luxlab_players (
  id uuid primary key,
  name text not null check (char_length(btrim(name)) between 2 and 32),
  name_key text not null unique check (char_length(btrim(name_key)) between 2 and 32),
  xp integer not null default 0 check (xp >= 0),
  lux integer not null default 0 check (lux >= 0),
  streak integer not null default 0 check (streak >= 0),
  completed_modules_count integer not null default 0 check (completed_modules_count >= 0),
  completed_scenarios_count integer not null default 0 check (completed_scenarios_count >= 0),
  state_snapshot jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_luxlab_players_leaderboard
  on public.luxlab_players (xp desc, streak desc, updated_at asc);

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.luxlab_players to anon, authenticated;

alter table public.luxlab_players enable row level security;

drop policy if exists "luxlab_players_select_all" on public.luxlab_players;
create policy "luxlab_players_select_all"
  on public.luxlab_players
  for select
  to anon, authenticated
  using (true);

drop policy if exists "luxlab_players_insert_public" on public.luxlab_players;
create policy "luxlab_players_insert_public"
  on public.luxlab_players
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 2 and 32
    and char_length(btrim(name_key)) between 2 and 32
    and xp >= 0
    and lux >= 0
    and streak >= 0
  );

drop policy if exists "luxlab_players_update_public" on public.luxlab_players;
create policy "luxlab_players_update_public"
  on public.luxlab_players
  for update
  to anon, authenticated
  using (true)
  with check (
    char_length(btrim(name)) between 2 and 32
    and char_length(btrim(name_key)) between 2 and 32
    and xp >= 0
    and lux >= 0
    and streak >= 0
  );
