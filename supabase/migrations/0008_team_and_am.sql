-- =====================================================================
-- Multi-AM support: add the 'am' role, AM initials, client assignment,
-- a staff helper, and RLS so AMs can manage client data (full transparency).
-- =====================================================================

alter table public.app_users drop constraint app_users_role_check;
alter table public.app_users add constraint app_users_role_check
  check (role in ('admin', 'am', 'client'));

alter table public.app_users add column if not exists initials text;
alter table public.clients add column if not exists assigned_am uuid references auth.users(id);

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.app_users
    where id = auth.uid() and role in ('admin', 'am')
  );
$$;

create policy "clients staff all" on public.clients
  for all using (public.is_staff()) with check (public.is_staff());
create policy "answers staff read" on public.answers
  for select using (public.is_staff());
create policy "answers staff update" on public.answers
  for update using (public.is_staff()) with check (public.is_staff());
create policy "files staff read" on public.files
  for select using (public.is_staff());
create policy "files staff delete" on public.files
  for delete using (public.is_staff());
create policy "creddel staff all" on public.credential_deletions
  for all using (public.is_staff()) with check (public.is_staff());
