-- Scores at the Doors: cloud sync schema.
-- Each visit is stored as a JSON document; the app merges by updated_at (last write wins)
-- and uses the `deleted` flag so deletions sync between devices.

create table if not exists public.visits (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null,
  deleted boolean not null default false
);

create index if not exists visits_user_updated_idx on public.visits (user_id, updated_at);

alter table public.visits enable row level security;

drop policy if exists "Users manage their own visits" on public.visits;
create policy "Users manage their own visits"
  on public.visits
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
