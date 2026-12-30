-- Run this in Supabase → SQL Editor → New query → Run  (safe to run more than once)

create table if not exists public.invitations (
  slug        text primary key,
  edit_token  text not null,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- v3: email of the person who created the invitation (RSVP alerts + edit-link recovery)
alter table public.invitations add column if not exists owner_email text;
create index if not exists invitations_owner_email_idx on public.invitations(owner_email);

-- v4: auto-delete warning sent?
alter table public.invitations add column if not exists delete_warned boolean not null default false;

create table if not exists public.rsvps (
  id          uuid primary key,
  slug        text not null references public.invitations(slug) on delete cascade,
  name        text not null,
  phone       text,
  attending   boolean not null default true,
  guests      int not null default 1,
  message     text,
  created_at  timestamptz not null default now()
);
create index if not exists rsvps_slug_idx on public.rsvps(slug);

create table if not exists public.wishes (
  id          uuid primary key,
  slug        text not null references public.invitations(slug) on delete cascade,
  name        text not null,
  message     text not null,
  created_at  timestamptz not null default now()
);
create index if not exists wishes_slug_idx on public.wishes(slug);

-- Lock tables: only the server (service_role key) can read/write.
alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;
alter table public.wishes enable row level security;

-- Give the server key (service_role) access. Newer Supabase projects don't grant this automatically.
grant usage on schema public to service_role;
grant all on table public.invitations, public.rsvps, public.wishes to service_role;
alter default privileges in schema public grant all on tables to service_role;

-- Public bucket for uploaded photos and music
insert into storage.buckets (id, name, public)
values ('invites', 'invites', true)
on conflict (id) do nothing;

-- Make the new tables visible to the API immediately
notify pgrst, 'reload schema';
