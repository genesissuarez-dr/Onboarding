-- =====================================================================
-- Digital Resource Portal — Initial schema
-- Run this in the Supabase SQL editor (one-time setup).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- app_users: links auth.users to a role (admin or client)
-- ---------------------------------------------------------------------
create table public.app_users (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'client')),
  full_name text,
  created_at timestamptz not null default now()
);

-- Auto-create an app_users row whenever a new auth user signs up.
-- The role is taken from app_metadata.role (set by us on createUser),
-- defaulting to 'client'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.app_users (id, role, full_name)
  values (
    new.id,
    coalesce(new.raw_app_meta_data->>'role', 'client'),
    coalesce(new.raw_user_meta_data->>'full_name', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helper used by RLS policies. SECURITY DEFINER avoids RLS recursion.
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.app_users where id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- clients: one per client business being onboarded
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  client_email text not null,
  client_name text not null,
  industry_hint text,                          -- e.g. 'dental', 'fitness'
  is_stretch_zone boolean not null default false, -- enables LoyalSnap service
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'complete')),
  selected_service_ids uuid[] not null default '{}',
  submitted_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index idx_clients_status on public.clients(status);
create index idx_clients_last_activity on public.clients(last_activity_at desc);
create index idx_clients_created_by on public.clients(created_by);

-- ---------------------------------------------------------------------
-- services: the 12 service offerings (admin-editable)
-- ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  is_conditional boolean not null default false,
  condition_field text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- sections: groupings of questions. Either CORE (service_id null)
-- or attached to a specific service.
-- ---------------------------------------------------------------------
create table public.sections (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references public.services(id) on delete cascade,
  slug text not null,
  name text not null,
  description text,
  sort_order int not null default 0,
  is_core boolean not null default false,
  is_active boolean not null default true,
  conditional_on text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (service_id, slug)
);

create index idx_sections_service on public.sections(service_id);

-- ---------------------------------------------------------------------
-- questions
-- ---------------------------------------------------------------------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections(id) on delete cascade,
  slug text not null,
  label text not null,
  helper_text text,
  placeholder text,
  question_type text not null check (question_type in (
    'text','textarea','email','tel','url','number','date','color',
    'select','multi_select','radio','checkbox',
    'file','address','schedule','repeat_group','password','credential_group'
  )),
  options jsonb not null default '[]'::jsonb,
  config jsonb not null default '{}'::jsonb,
  is_required boolean not null default false,
  is_sensitive boolean not null default false,
  sort_order int not null default 0,
  is_active boolean not null default true,
  conditional_on_question_id uuid references public.questions(id) on delete set null,
  conditional_on_value text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (section_id, slug)
);

create index idx_questions_section on public.questions(section_id);

-- ---------------------------------------------------------------------
-- answers: one per (client, question)
-- For is_sensitive=true questions, value_text holds AES-GCM ciphertext.
-- ---------------------------------------------------------------------
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  value_text text,
  value_json jsonb,
  is_encrypted boolean not null default false,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (client_id, question_id)
);

create index idx_answers_client on public.answers(client_id);

-- ---------------------------------------------------------------------
-- files: uploaded file metadata (binary lives in Supabase Storage)
-- ---------------------------------------------------------------------
create table public.files (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  storage_path text not null,
  original_filename text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_at timestamptz not null default now()
);

create index idx_files_client on public.files(client_id);

-- ---------------------------------------------------------------------
-- credential_deletions: audit log of "marked imported & deleted" actions
-- ---------------------------------------------------------------------
create table public.credential_deletions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  deleted_at timestamptz not null default now(),
  deleted_by uuid not null references auth.users(id),
  notes text
);

-- ---------------------------------------------------------------------
-- Updated_at triggers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_services_updated  before update on public.services  for each row execute function public.set_updated_at();
create trigger trg_sections_updated  before update on public.sections  for each row execute function public.set_updated_at();
create trigger trg_questions_updated before update on public.questions for each row execute function public.set_updated_at();
create trigger trg_answers_updated   before update on public.answers   for each row execute function public.set_updated_at();

-- Last-activity bump on answers / files
create or replace function public.bump_client_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.clients
     set last_activity_at = now(),
         status = case when status = 'not_started' then 'in_progress' else status end
   where id = new.client_id;
  return new;
end;
$$;

create trigger trg_answers_bump after insert or update on public.answers
  for each row execute function public.bump_client_activity();
create trigger trg_files_bump after insert on public.files
  for each row execute function public.bump_client_activity();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.app_users             enable row level security;
alter table public.clients               enable row level security;
alter table public.services              enable row level security;
alter table public.sections              enable row level security;
alter table public.questions             enable row level security;
alter table public.answers               enable row level security;
alter table public.files                 enable row level security;
alter table public.credential_deletions  enable row level security;

-- app_users
create policy "app_users self read" on public.app_users
  for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "app_users admin write" on public.app_users
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- clients
create policy "clients self read" on public.clients
  for select using (user_id = auth.uid() or public.current_user_role() = 'admin');
create policy "clients self update" on public.clients
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "clients admin all" on public.clients
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- services / sections / questions: any logged-in user may read; admins write
create policy "services read"       on public.services       for select using (auth.role() = 'authenticated');
create policy "services admin all"  on public.services       for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
create policy "sections read"       on public.sections       for select using (auth.role() = 'authenticated');
create policy "sections admin all"  on public.sections       for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
create policy "questions read"      on public.questions      for select using (auth.role() = 'authenticated');
create policy "questions admin all" on public.questions      for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- answers
create policy "answers self all" on public.answers
  for all using (client_id in (select id from public.clients where user_id = auth.uid()))
  with check (client_id in (select id from public.clients where user_id = auth.uid()));
create policy "answers admin read"   on public.answers for select using (public.current_user_role() = 'admin');
create policy "answers admin update" on public.answers for update using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- files
create policy "files self all" on public.files
  for all using (client_id in (select id from public.clients where user_id = auth.uid()))
  with check (client_id in (select id from public.clients where user_id = auth.uid()));
create policy "files admin read"   on public.files for select using (public.current_user_role() = 'admin');
create policy "files admin delete" on public.files for delete using (public.current_user_role() = 'admin');

-- credential_deletions: admins only
create policy "creddel admin all" on public.credential_deletions
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- =====================================================================
-- Storage bucket for client uploads
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('client-uploads', 'client-uploads', false, 104857600, null) -- 100 MB
on conflict (id) do nothing;

-- Storage policies (path layout: {clientId}/{questionSlug}/{filename})
create policy "storage client upload own" on storage.objects for insert with check (
  bucket_id = 'client-uploads'
  and (storage.foldername(name))[1] in (select id::text from public.clients where user_id = auth.uid())
);

create policy "storage client read own" on storage.objects for select using (
  bucket_id = 'client-uploads' and (
    (storage.foldername(name))[1] in (select id::text from public.clients where user_id = auth.uid())
    or public.current_user_role() = 'admin'
  )
);

create policy "storage client delete own" on storage.objects for delete using (
  bucket_id = 'client-uploads'
  and (storage.foldername(name))[1] in (select id::text from public.clients where user_id = auth.uid())
);

create policy "storage admin delete" on storage.objects for delete using (
  bucket_id = 'client-uploads' and public.current_user_role() = 'admin'
);
