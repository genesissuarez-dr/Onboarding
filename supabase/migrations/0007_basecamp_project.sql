-- =====================================================================
-- Store each client's Basecamp project URL so the submit webhook can
-- route the to-do into the correct project.
-- =====================================================================
alter table public.clients
  add column if not exists basecamp_project_url text;
