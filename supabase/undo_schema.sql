-- =====================================================================
-- Undo everything created by schema.sql
-- Run this in the Supabase SQL editor.
-- =====================================================================

-- Storage policies
drop policy if exists "pdfs_delete_own" on storage.objects;
drop policy if exists "pdfs_update_own" on storage.objects;
drop policy if exists "pdfs_insert_own" on storage.objects;
drop policy if exists "pdfs_select_own" on storage.objects;

-- Storage bucket
delete from storage.buckets where id = 'pdfs';

-- Annotations policies
drop policy if exists "annotations_delete_own" on public.annotations;
drop policy if exists "annotations_update_own" on public.annotations;
drop policy if exists "annotations_insert_own" on public.annotations;
drop policy if exists "annotations_select_own" on public.annotations;

-- Documents policies
drop policy if exists "documents_delete_own" on public.documents;
drop policy if exists "documents_update_own" on public.documents;
drop policy if exists "documents_insert_own" on public.documents;
drop policy if exists "documents_select_own" on public.documents;

-- Triggers
drop trigger if exists annotations_set_updated_at on public.annotations;
drop trigger if exists documents_set_updated_at on public.documents;

-- Function
drop function if exists public.set_updated_at();

-- Tables (annotations first due to FK dependency on documents)
drop table if exists public.annotations;
drop table if exists public.documents;

-- Extensions
drop extension if exists "pgcrypto";
