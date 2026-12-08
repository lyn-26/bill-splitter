-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

create table if not exists public.splits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  title         text,
  mode          text not null check (mode in ('even', 'items')),
  subtotal_cents integer not null,
  tax_cents     integer not null,
  tip_percent   numeric not null,
  tip_cents     integer not null,
  total_cents   integer not null,
  people        jsonb not null,  -- [{ name, food_cents, tax_cents, tip_cents, total_cents }]
  items         jsonb not null default '[]'::jsonb  -- [{ name, price_cents, shared_by: [names] }]
);

create index if not exists splits_user_created_idx
  on public.splits (user_id, created_at desc);

-- Row Level Security: each user can only see, add and delete their own splits.
alter table public.splits enable row level security;

drop policy if exists "Users can read their own splits" on public.splits;
create policy "Users can read their own splits"
  on public.splits for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add their own splits" on public.splits;
create policy "Users can add their own splits"
  on public.splits for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own splits" on public.splits;
create policy "Users can delete their own splits"
  on public.splits for delete
  to authenticated
  using (auth.uid() = user_id);
