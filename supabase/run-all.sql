-- EduFlow: run this ONCE in Supabase SQL Editor (new project)
-- Combines 001_eduflow_data.sql + 002_auth_workspaces_rls.sql

-- ========== 001: eduflow_data ==========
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

drop policy if exists "eduflow_data_anon_all" on public.eduflow_data;
create policy "eduflow_data_anon_all"
  on public.eduflow_data
  for all
  to anon, authenticated
  using (true)
  with check (true);

do $$
begin
  alter publication supabase_realtime add table public.eduflow_data;
exception when duplicate_object then null;
end $$;

-- ========== 002: auth + workspaces + RLS ==========
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index if not exists workspace_members_user_idx
  on public.workspace_members (user_id);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'eduflow_data'
      and column_name = 'workspace_id'
      and data_type = 'text'
  ) then
    delete from public.eduflow_data
      where workspace_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
    alter table public.eduflow_data
      alter column workspace_id type uuid using workspace_id::uuid;
  end if;
end $$;

alter table public.eduflow_data
  drop constraint if exists eduflow_data_workspace_id_fkey;

alter table public.eduflow_data
  add constraint eduflow_data_workspace_id_fkey
  foreign key (workspace_id) references public.workspaces(id) on delete cascade;

create or replace function public.is_workspace_member(wid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = wid and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_workspace_owner(wid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = wid and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

create or replace function public.create_workspace_with_owner(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  insert into public.workspaces (name) values (trim(p_name)) returning id into new_id;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_id, auth.uid(), 'owner');
  return new_id;
end;
$$;

grant execute on function public.create_workspace_with_owner(text) to authenticated;

alter table public.workspaces enable row level security;
drop policy if exists "workspaces_select_member" on public.workspaces;
create policy "workspaces_select_member" on public.workspaces for select to authenticated
  using (public.is_workspace_member(id));
drop policy if exists "workspaces_update_owner" on public.workspaces;
create policy "workspaces_update_owner" on public.workspaces for update to authenticated
  using (public.is_workspace_owner(id)) with check (public.is_workspace_owner(id));

alter table public.workspace_members enable row level security;
drop policy if exists "members_select_same_workspace" on public.workspace_members;
create policy "members_select_same_workspace" on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));
drop policy if exists "members_insert_owner" on public.workspace_members;
create policy "members_insert_owner" on public.workspace_members for insert to authenticated
  with check (public.is_workspace_owner(workspace_id) or user_id = auth.uid());

alter table public.eduflow_data enable row level security;
drop policy if exists "eduflow_data_anon_all" on public.eduflow_data;
drop policy if exists "eduflow_data_select_member" on public.eduflow_data;
create policy "eduflow_data_select_member" on public.eduflow_data for select to authenticated
  using (public.is_workspace_member(workspace_id));
drop policy if exists "eduflow_data_insert_member" on public.eduflow_data;
create policy "eduflow_data_insert_member" on public.eduflow_data for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
drop policy if exists "eduflow_data_update_member" on public.eduflow_data;
create policy "eduflow_data_update_member" on public.eduflow_data for update to authenticated
  using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "eduflow_data_delete_member" on public.eduflow_data;
create policy "eduflow_data_delete_member" on public.eduflow_data for delete to authenticated
  using (public.is_workspace_member(workspace_id));
