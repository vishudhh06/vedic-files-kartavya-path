create table if not exists public.library_references (
  record_id text primary key,
  status text not null check (status in ('draft', 'published')),
  record jsonb not null check (jsonb_typeof(record) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists library_references_published_updated_idx
  on public.library_references (updated_at)
  where status = 'published';

alter table public.library_references enable row level security;
revoke all on table public.library_references from anon, authenticated;
grant select, insert, update, delete on table public.library_references to service_role;
