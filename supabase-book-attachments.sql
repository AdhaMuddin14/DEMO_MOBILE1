-- Review existing bucket visibility and restrictions before running this script.
select id, name, public, allowed_mime_types
from storage.buckets
where id in ('book-documents', 'book-covers');

-- Create only missing buckets. Existing bucket configuration is left unchanged.
do $$
begin
  if not exists (
    select 1 from storage.buckets where id = 'book-documents'
  ) then
    insert into storage.buckets (id, name, public, allowed_mime_types)
    values ('book-documents', 'book-documents', false, array['application/pdf']);
  end if;

  if not exists (
    select 1 from storage.buckets where id = 'book-covers'
  ) then
    insert into storage.buckets (id, name, public, allowed_mime_types)
    values ('book-covers', 'book-covers', false, array['image/*']);
  end if;
end
$$;

-- One current document/cover pair is stored per authenticated user.
create table if not exists public.book_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  document_name text,
  document_path text,
  document_mime_type text,
  document_size bigint check (document_size is null or document_size >= 0),
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.book_attachments
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.set_book_attachments_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_book_attachments_updated_at
  on public.book_attachments;
create trigger set_book_attachments_updated_at
  before update on public.book_attachments
  for each row
  execute function public.set_book_attachments_updated_at();

alter table public.book_attachments enable row level security;
grant select, insert, update, delete on public.book_attachments to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'book_attachments'
      and policyname = 'book_attachments_select_own'
  ) then
    create policy book_attachments_select_own
      on public.book_attachments for select to authenticated
      using ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'book_attachments'
      and policyname = 'book_attachments_insert_own'
  ) then
    create policy book_attachments_insert_own
      on public.book_attachments for insert to authenticated
      with check ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'book_attachments'
      and policyname = 'book_attachments_update_own'
  ) then
    create policy book_attachments_update_own
      on public.book_attachments for update to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'book_attachments'
      and policyname = 'book_attachments_delete_own'
  ) then
    create policy book_attachments_delete_own
      on public.book_attachments for delete to authenticated
      using ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'book_attachments_storage_select_own'
  ) then
    create policy book_attachments_storage_select_own
      on storage.objects for select to authenticated
      using (
        bucket_id in ('book-documents', 'book-covers')
        and (storage.foldername(name))[1] = (select auth.uid()::text)
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'book_attachments_storage_insert_own'
  ) then
    create policy book_attachments_storage_insert_own
      on storage.objects for insert to authenticated
      with check (
        bucket_id in ('book-documents', 'book-covers')
        and (storage.foldername(name))[1] = (select auth.uid()::text)
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'book_attachments_storage_delete_own'
  ) then
    create policy book_attachments_storage_delete_own
      on storage.objects for delete to authenticated
      using (
        bucket_id in ('book-documents', 'book-covers')
        and (storage.foldername(name))[1] = (select auth.uid()::text)
      );
  end if;
end
$$;

notify pgrst, 'reload schema';
