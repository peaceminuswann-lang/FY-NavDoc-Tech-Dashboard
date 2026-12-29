-- Public dashboard visitors can read this table. The Firebase-token migration
-- installs guarded RLS policies for writes, including verified tokens routed as
-- the anon database role when they have no Supabase role claim.
create table if not exists public.app_storage (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
);

alter table public.app_storage enable row level security;
