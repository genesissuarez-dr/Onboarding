-- =====================================================================
-- Adds a persistent portal_token to each client so they can re-enter
-- the portal at any time via the same URL until they submit.
-- The token is generated automatically for new and existing clients.
-- =====================================================================

alter table public.clients
  add column if not exists portal_token uuid not null default gen_random_uuid();

create unique index if not exists idx_clients_portal_token
  on public.clients(portal_token);
