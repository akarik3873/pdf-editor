-- =====================================================================
-- PDF Editor — Supabase schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- It is idempotent: safe to re-run.
-- =====================================================================

-- Extensions --------------------------------------------------------------
create extension if not exists "pgcrypto";

-- =====================================================================
-- Tables
-- =====================================================================

-- documents: one row per uploaded PDF
create table if not exists public.documents (
    id            uuid primary key default gen_random_uuid(),
    user_id       uuid not null references auth.users(id) on delete cascade,
    title         text not null,
    storage_path  text not null unique,
    page_count    integer,
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now()
);

create index if not exists documents_user_id_idx
    on public.documents(user_id);

create index if not exists documents_created_at_idx
    on public.documents(created_at desc);

-- annotations: highlights / underlines / strikes / text boxes / ink
create table if not exists public.annotations (
    id           uuid primary key default gen_random_uuid(),
    document_id  uuid not null references public.documents(id) on delete cascade,
    user_id      uuid not null references auth.users(id) on delete cascade,
    page         integer not null check (page >= 1),
    tool         text   not null check (
        tool in ('highlight','underline','strike','text','pen','select','eraser')
    ),
    color        text,
    data         jsonb  not null default '{}'::jsonb,
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);

create index if not exists annotations_document_id_idx
    on public.annotations(document_id);

create index if not exists annotations_user_id_idx
    on public.annotations(user_id);

create index if not exists annotations_doc_page_idx
    on public.annotations(document_id, page);

-- =====================================================================
-- updated_at triggers
-- =====================================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
    before update on public.documents
    for each row execute function public.set_updated_at();

drop trigger if exists annotations_set_updated_at on public.annotations;
create trigger annotations_set_updated_at
    before update on public.annotations
    for each row execute function public.set_updated_at();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.documents   enable row level security;
alter table public.annotations enable row level security;

-- documents: users can only see/modify their own documents
drop policy if exists "documents_select_own" on public.documents;
create policy "documents_select_own"
    on public.documents for select
    using (auth.uid() = user_id);

drop policy if exists "documents_insert_own" on public.documents;
create policy "documents_insert_own"
    on public.documents for insert
    with check (auth.uid() = user_id);

drop policy if exists "documents_update_own" on public.documents;
create policy "documents_update_own"
    on public.documents for update
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

drop policy if exists "documents_delete_own" on public.documents;
create policy "documents_delete_own"
    on public.documents for delete
    using (auth.uid() = user_id);

-- annotations: users can only see/modify their own annotations
drop policy if exists "annotations_select_own" on public.annotations;
create policy "annotations_select_own"
    on public.annotations for select
    using (auth.uid() = user_id);

drop policy if exists "annotations_insert_own" on public.annotations;
create policy "annotations_insert_own"
    on public.annotations for insert
    with check (auth.uid() = user_id);

drop policy if exists "annotations_update_own" on public.annotations;
create policy "annotations_update_own"
    on public.annotations for update
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

drop policy if exists "annotations_delete_own" on public.annotations;
create policy "annotations_delete_own"
    on public.annotations for delete
    using (auth.uid() = user_id);

-- =====================================================================
-- Storage bucket for PDFs
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('pdfs', 'pdfs', false)
on conflict (id) do nothing;

-- Storage policies: only the owning user (by first path segment = user_id)
-- can read/write their own files.
drop policy if exists "pdfs_select_own" on storage.objects;
create policy "pdfs_select_own"
    on storage.objects for select
    using (
        bucket_id = 'pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
    );

drop policy if exists "pdfs_insert_own" on storage.objects;
create policy "pdfs_insert_own"
    on storage.objects for insert
    with check (
        bucket_id = 'pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
    );

drop policy if exists "pdfs_update_own" on storage.objects;
create policy "pdfs_update_own"
    on storage.objects for update
    using (
        bucket_id = 'pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
    );

drop policy if exists "pdfs_delete_own" on storage.objects;
create policy "pdfs_delete_own"
    on storage.objects for delete
    using (
        bucket_id = 'pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
    );
