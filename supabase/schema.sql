create table if not exists public.forge_workspace (
  id text primary key check (id = 'owner'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.forge_workspace enable row level security;
revoke all on public.forge_workspace from anon, authenticated;
grant select, insert, update on public.forge_workspace to service_role;

-- Separate encrypted OAuth credentials. Never use the workspace backup table for tokens.
create table if not exists public.forge_etsy_auth (
  id text primary key check (id in ('state','token')),
  sealed text not null,
  updated_at timestamptz not null default now()
);
alter table public.forge_etsy_auth enable row level security;
revoke all on public.forge_etsy_auth from public, anon, authenticated;
grant select, insert, update on public.forge_etsy_auth to service_role;
