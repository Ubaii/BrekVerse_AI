-- BrekVerse AI — Koneksi OAuth layanan eksternal (hanya diakses backend service role)

create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null
    check (provider in ('google_calendar', 'gmail', 'notion')),
  account_label text not null default '',
  -- Token OAuth sensitif: tidak pernah diberikan ke role anon/authenticated.
  access_token text not null,
  refresh_token text,
  token_expires_at timestamptz,
  scopes text not null default '',
  status text not null default 'connected'
    check (status in ('connected', 'revoked')),
  connected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists idx_integration_connections_user
  on public.integration_connections (user_id);

drop trigger if exists trg_integration_connections_updated_at
  on public.integration_connections;
create trigger trg_integration_connections_updated_at
  before update on public.integration_connections
  for each row execute function public.set_updated_at();

alter table public.integration_connections enable row level security;

comment on table public.integration_connections is
  'Token OAuth layanan eksternal. Hanya backend (service_role) yang boleh mengakses.';
comment on column public.integration_connections.access_token is
  'Access token OAuth sensitif. Jangan pernah diekspos ke browser.';

revoke all on table public.integration_connections from public, anon, authenticated;

grant all privileges on table public.integration_connections to service_role;
