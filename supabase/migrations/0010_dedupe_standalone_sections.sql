-- =====================================================================
-- Postgres treats NULL ≠ NULL in unique constraints, so the existing
-- unique(service_id, slug) constraint on sections allowed duplicate
-- "standalone" sections (service_id = null) with the same slug if their
-- seed was ever run twice. Clean up any duplicates and add a partial
-- unique index so it can't recur.
-- =====================================================================

delete from public.sections
 where service_id is null
   and id not in (
     select distinct on (slug) id
       from public.sections
      where service_id is null
      order by slug, created_at asc
   );

create unique index if not exists idx_sections_unique_standalone_slug
  on public.sections (slug) where service_id is null;
