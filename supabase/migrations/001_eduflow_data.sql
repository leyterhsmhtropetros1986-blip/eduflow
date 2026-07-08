-- EduFlow cloud data store (JSONB per workspace + storage key)
-- Run in Supabase SQL editor or via CLI

create table if not exists public.eduflow_data (
  workspace_id text not null,
  storage_key text not null,
  data jsonb,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, storage_key)
);

create index if not exists eduflow_data_workspace_idx
  on public.eduflow_data (workspace_id);

alter table public.eduflow_data enable row level security;

-- MVP: allow anon access (upgrade to auth-based RLS before multi-tenant production)
drop policy if exists "eduflow_data_anon_all" on public.eduflow_data;
create policy "eduflow_data_anon_all"
  on public.eduflow_data
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- Realtime for cross-device sync
alter publication supabase_realtime add table public.eduflow_data;
