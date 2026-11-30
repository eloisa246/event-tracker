-- Milieu sync: one encrypted Atlas per person.
-- The payload is encrypted in the browser before upload; the server never sees it in plain text.
create table if not exists public.atlases (
  user_id uuid primary key references auth.users on delete cascade,
  payload text not null,
  updated_at timestamptz not null default now()
);
alter table public.atlases enable row level security;
drop policy if exists "Own atlas only" on public.atlases;
create policy "Own atlas only" on public.atlases
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
