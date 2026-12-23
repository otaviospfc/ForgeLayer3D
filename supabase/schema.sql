create table if not exists public.forge_workspace (
  id text primary key check (id = 'owner'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.forge_workspace enable row level security;
revoke all on public.forge_workspace from anon, authenticated;
grant select, insert, update on public.forge_workspace to service_role;
