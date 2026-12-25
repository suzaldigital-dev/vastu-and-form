-- Vastu & Form — Architect & Interior Designer Portfolio & Client Connect Portal
-- Supabase schema for the NEW project `vastu-and-form-portal` only.
-- Run this in the SQL Editor of the new project. Never run it against the
-- existing live project.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Application profile + role for every Supabase Auth user.
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'client' check (role in ('client', 'mediator', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  phone text not null default '',
  city text not null default '',
  saved_designers text[] not null default '{}',
  designer_id text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  -- Explicit project-owner requirement: admin can view each account's password
  -- in the Admin Panel. Stored in plain text for that purpose only; RLS keeps
  -- rows restricted to the account owner and administrators.
  password_plain text not null default ''
);

alter table public.users add column if not exists password_plain text not null default '';

-- Mediator studio / property listing profile.
create table if not exists public.listings (
  id text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  studio text not null,
  monogram text not null default 'VF',
  tagline text not null default '',
  expertise text not null default 'Architecture & Interior Design',
  specializations text[] not null default '{}',
  bio text not null default '',
  city text not null default '',
  state text not null default '',
  experience integer not null default 0,
  budget_min numeric not null default 0,
  budget_max numeric not null default 0,
  styles text[] not null default '{}',
  cover_image text not null default '',
  founded integer not null default extract(year from now())::integer,
  team_size integer not null default 1,
  coa_reg text not null default '',
  iiid_id text not null default '',
  email text not null default '',
  phone text not null default '',
  awards text[] not null default '{}',
  services text[] not null default '{}',
  popularity integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_user_id_idx on public.listings (user_id);

-- Portfolio projects published by a listing/studio.
create table if not exists public.projects (
  id text primary key,
  designer_id text not null references public.listings (id) on delete cascade,
  title text not null,
  category text not null default '',
  style text not null default '',
  location text not null default '',
  area numeric not null default 0,
  year integer not null default extract(year from now())::integer,
  description text not null default '',
  image text not null default '',
  materials text[] not null default '{}',
  gallery text[] not null default '{}',
  status text not null default 'published' check (status in ('published', 'flagged', 'hidden')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  moderated_at timestamptz
);

create index if not exists projects_designer_id_idx on public.projects (designer_id);

-- Client project briefs / conversations with a studio.
create table if not exists public.inquiries (
  id text primary key,
  designer_id text not null references public.listings (id) on delete cascade,
  client_id uuid not null references public.users (id) on delete cascade,
  client_name text not null,
  client_email text not null,
  client_phone text not null default '',
  project_type text not null default '',
  city text not null default '',
  area numeric not null default 0,
  budget numeric not null default 0,
  timeline text not null default '',
  requirements text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'Responded', 'Accepted', 'Closed')),
  timeline_history jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists inquiries_client_id_idx on public.inquiries (client_id);
create index if not exists inquiries_designer_id_idx on public.inquiries (designer_id);

-- Studio reviews written by clients.
create table if not exists public.reviews (
  id text primary key,
  designer_id text not null references public.listings (id) on delete cascade,
  client_id uuid not null references public.users (id) on delete cascade,
  client_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text not null,
  body text not null,
  project_title text not null default '',
  status text not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (designer_id, client_id)
);

-- Moderation reports submitted by signed-in users.
create table if not exists public.reports (
  id text primary key,
  target_type text not null check (target_type in ('project', 'designer', 'review')),
  target_id text not null,
  target_label text not null,
  reporter_id uuid not null references public.users (id) on delete cascade,
  reporter_name text not null,
  reason text not null,
  details text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text,
  resolution_note text not null default ''
);

create index if not exists reports_reporter_id_idx on public.reports (reporter_id);

-- Audit trail shown in the Admin Panel.
create table if not exists public.activity_logs (
  id text primary key,
  actor_id uuid references public.users (id) on delete set null,
  actor_name text not null default 'System',
  action text not null,
  target_type text not null default 'system',
  target_label text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);

-- Anonymous + signed-in page-visit analytics (Admin Panel KPI).
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  path text not null default '/',
  user_id uuid references public.users (id) on delete set null,
  visitor_id text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists site_visits_created_at_idx on public.site_visits (created_at desc);

-- ---------------------------------------------------------------------------
-- Privilege helpers & triggers
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

-- Every new Auth user gets a client profile. Role is never accepted from signup
-- metadata, and only an administrator can promote a client to mediator.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, email, phone, city, role, status)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    'client',
    'active'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Block non-admin privilege escalation (role, status, studio assignment).
create or replace function public.guard_user_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and (
       new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.designer_id is distinct from old.designer_id
     ) then
    raise exception 'Only an administrator can change role, status or studio assignment.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_user_privileges on public.users;
create trigger guard_user_privileges
  before update on public.users
  for each row execute function public.guard_user_privileges();

-- Admin-only hard delete. Runs as definer so it can remove the Supabase Auth
-- user (which the browser anon key can never do); verifies the caller is an
-- active administrator before deleting. Public profile + listings + records
-- cascade automatically.
create or replace function public.admin_delete_user(target_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if target_id = auth.uid() then
    raise exception 'You cannot delete your own administrator account.';
  end if;
  delete from auth.users where id = target_id;
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.listings enable row level security;
alter table public.projects enable row level security;
alter table public.inquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.activity_logs enable row level security;
alter table public.site_visits enable row level security;

-- users ---------------------------------------------------------------------
drop policy if exists "users_select_own_or_admin" on public.users;
create policy "users_select_own_or_admin" on public.users
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "users_insert_own_client" on public.users;
create policy "users_insert_own_client" on public.users
  for insert with check (id = auth.uid() and role = 'client' and status = 'active');

drop policy if exists "users_update_own_or_admin" on public.users;
create policy "users_update_own_or_admin" on public.users
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "users_delete_admin" on public.users;
create policy "users_delete_admin" on public.users
  for delete using (public.is_admin() and id <> auth.uid());

-- listings (public directory) -------------------------------------------------
drop policy if exists "listings_select_public" on public.listings;
create policy "listings_select_public" on public.listings
  for select using (true);

drop policy if exists "listings_insert_owner_or_admin" on public.listings;
create policy "listings_insert_owner_or_admin" on public.listings
  for insert with check (
    public.is_admin()
    or (
      user_id = auth.uid()
      and exists (
        select 1 from public.users u
        where u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
      )
    )
  );

drop policy if exists "listings_update_owner_or_admin" on public.listings;
create policy "listings_update_owner_or_admin" on public.listings
  for update using (
    public.is_admin()
    or (
      user_id = auth.uid()
      and exists (
        select 1 from public.users u
        where u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
      )
    )
  )
  with check (
    public.is_admin()
    or (
      user_id = auth.uid()
      and exists (
        select 1 from public.users u
        where u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
      )
    )
  );

drop policy if exists "listings_delete_admin" on public.listings;
create policy "listings_delete_admin" on public.listings
  for delete using (public.is_admin());

-- projects -------------------------------------------------------------------
drop policy if exists "projects_select_public" on public.projects;
create policy "projects_select_public" on public.projects
  for select using (true);

drop policy if exists "projects_insert_owner_or_admin" on public.projects;
create policy "projects_insert_owner_or_admin" on public.projects
  for insert with check (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      join public.users u on u.id = l.user_id
      where l.id = designer_id and u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
    )
  );

drop policy if exists "projects_update_owner_or_admin" on public.projects;
create policy "projects_update_owner_or_admin" on public.projects
  for update using (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      join public.users u on u.id = l.user_id
      where l.id = designer_id and u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      join public.users u on u.id = l.user_id
      where l.id = designer_id and u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
    )
  );

drop policy if exists "projects_delete_owner_or_admin" on public.projects;
create policy "projects_delete_owner_or_admin" on public.projects
  for delete using (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      join public.users u on u.id = l.user_id
      where l.id = designer_id and u.id = auth.uid() and u.role = 'mediator' and u.status = 'active'
    )
  );

-- inquiries ------------------------------------------------------------------
drop policy if exists "inquiries_select_participants" on public.inquiries;
create policy "inquiries_select_participants" on public.inquiries
  for select using (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = designer_id and l.user_id = auth.uid()
    )
  );

drop policy if exists "inquiries_insert_client" on public.inquiries;
create policy "inquiries_insert_client" on public.inquiries
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'client' and u.status = 'active'
    )
  );

drop policy if exists "inquiries_update_participants" on public.inquiries;
create policy "inquiries_update_participants" on public.inquiries
  for update using (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = designer_id and l.user_id = auth.uid()
    )
  )
  with check (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = designer_id and l.user_id = auth.uid()
    )
  );

drop policy if exists "inquiries_delete_admin" on public.inquiries;
create policy "inquiries_delete_admin" on public.inquiries
  for delete using (public.is_admin());

-- reviews --------------------------------------------------------------------
drop policy if exists "reviews_select_public" on public.reviews;
create policy "reviews_select_public" on public.reviews
  for select using (true);

drop policy if exists "reviews_insert_own_client" on public.reviews;
create policy "reviews_insert_own_client" on public.reviews
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'client' and u.status = 'active'
    )
  );

drop policy if exists "reviews_update_own_or_admin" on public.reviews;
create policy "reviews_update_own_or_admin" on public.reviews
  for update using (client_id = auth.uid() or public.is_admin())
  with check (client_id = auth.uid() or public.is_admin());

drop policy if exists "reviews_delete_admin" on public.reviews;
create policy "reviews_delete_admin" on public.reviews
  for delete using (public.is_admin());

-- reports --------------------------------------------------------------------
drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin" on public.reports
  for select using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "reports_insert_auth" on public.reports;
create policy "reports_insert_auth" on public.reports
  for insert with check (
    reporter_id = auth.uid()
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.status = 'active'
    )
  );

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "reports_delete_admin" on public.reports;
create policy "reports_delete_admin" on public.reports
  for delete using (public.is_admin());

-- activity_logs --------------------------------------------------------------
drop policy if exists "activity_logs_select_own_or_admin" on public.activity_logs;
create policy "activity_logs_select_own_or_admin" on public.activity_logs
  for select using (actor_id = auth.uid() or public.is_admin());

drop policy if exists "activity_logs_insert_own" on public.activity_logs;
create policy "activity_logs_insert_own" on public.activity_logs
  for insert with check (actor_id = auth.uid());

-- site_visits ----------------------------------------------------------------
drop policy if exists "site_visits_insert_public" on public.site_visits;
create policy "site_visits_insert_public" on public.site_visits
  for insert with check (true);

drop policy if exists "site_visits_select_admin" on public.site_visits;
create policy "site_visits_select_admin" on public.site_visits
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Realtime: broadcast every table to subscribers (RLS still applies)
-- ---------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'users', 'listings', 'projects', 'inquiries', 'reviews', 'reports', 'activity_logs', 'site_visits'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

-- Make sure realtime delivers full row payloads and old ids for deletes.
alter table public.users replica identity full;
alter table public.listings replica identity full;
alter table public.projects replica identity full;
alter table public.inquiries replica identity full;
alter table public.reviews replica identity full;
alter table public.reports replica identity full;
alter table public.activity_logs replica identity full;
alter table public.site_visits replica identity full;

-- Initial audit entry (system actor, no user row required).
insert into public.activity_logs (id, actor_id, actor_name, action, target_type, target_label)
values ('log-initial', null, 'System', 'Initialised the portal schema.', 'system', 'Initial state')
on conflict (id) do nothing;

-- ===========================================================================
-- Upgrade: portal enhancements (24 Dec 2026)
-- ===========================================================================

-- Vastu & Form â€” portal upgrade (new project `vastu-and-form-portal` only)
-- Adds: featured/listed studios, review moderation, read receipts, newsletter,
-- consultation (site-visit) requests, media storage bucket + policies, realtime.

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------
alter table public.listings add column if not exists featured boolean not null default false;
alter table public.listings add column if not exists listed boolean not null default true;

-- ---------------------------------------------------------------------------
-- 2. New tables
-- ---------------------------------------------------------------------------

-- Newsletter subscribers (Footer "The Quarterly Dispatch").
create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Per-user read receipts for inquiry threads (unread badges).
create table if not exists public.inquiry_reads (
  inquiry_id text not null references public.inquiries (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (inquiry_id, user_id)
);

-- Site-visit / consultation requests booked from a studio profile.
create table if not exists public.consultation_requests (
  id text primary key,
  designer_id text not null references public.listings (id) on delete cascade,
  client_id uuid not null references public.users (id) on delete cascade,
  client_name text not null,
  client_email text not null,
  client_phone text not null default '',
  preferred_date date not null,
  preferred_slot text not null,
  mode text not null default 'In-person',
  notes text not null default '',
  status text not null default 'Requested'
    check (status in ('Requested', 'Confirmed', 'Declined', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists consultation_requests_designer_idx on public.consultation_requests (designer_id);
create index if not exists consultation_requests_client_idx on public.consultation_requests (client_id);
create index if not exists inquiry_reads_user_idx on public.inquiry_reads (user_id);

-- ---------------------------------------------------------------------------
-- 3. RLS for new tables + updated policies
-- ---------------------------------------------------------------------------
alter table public.newsletter_subscribers enable row level security;
alter table public.inquiry_reads enable row level security;
alter table public.consultation_requests enable row level security;

-- listings: public sees only listed studios; owners and admins still see hidden ones.
drop policy if exists "listings_select_public" on public.listings;
drop policy if exists "listings_select_listed_or_owner_admin" on public.listings;
create policy "listings_select_listed_or_owner_admin" on public.listings
  for select using (listed = true or user_id = auth.uid() or public.is_admin());

-- reviews: only published reviews are public; pending/hidden stay with owner + admin.
drop policy if exists "reviews_select_public" on public.reviews;
drop policy if exists "reviews_select_published_or_owner" on public.reviews;
create policy "reviews_select_published_or_owner" on public.reviews
  for select using (status = 'published' or client_id = auth.uid() or public.is_admin());

drop policy if exists "reviews_insert_own_client" on public.reviews;
create policy "reviews_insert_own_client" on public.reviews
  for insert with check (
    client_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'client' and u.status = 'active'
    )
  );

drop policy if exists "reviews_update_own_or_admin" on public.reviews;
create policy "reviews_update_own_or_admin" on public.reviews
  for update using (
    (client_id = auth.uid() and status in ('published', 'pending'))
    or public.is_admin()
  )
  with check (
    (client_id = auth.uid() and status = 'pending')
    or public.is_admin()
  );

-- newsletter
drop policy if exists "newsletter_insert_public" on public.newsletter_subscribers;
create policy "newsletter_insert_public" on public.newsletter_subscribers
  for insert with check (position('@' in email) > 1 and length(email) <= 160);

drop policy if exists "newsletter_select_admin" on public.newsletter_subscribers;
create policy "newsletter_select_admin" on public.newsletter_subscribers
  for select using (public.is_admin());

drop policy if exists "newsletter_delete_admin" on public.newsletter_subscribers;
create policy "newsletter_delete_admin" on public.newsletter_subscribers
  for delete using (public.is_admin());

-- inquiry read receipts
drop policy if exists "inquiry_reads_select_own_or_admin" on public.inquiry_reads;
create policy "inquiry_reads_select_own_or_admin" on public.inquiry_reads
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "inquiry_reads_insert_own" on public.inquiry_reads;
create policy "inquiry_reads_insert_own" on public.inquiry_reads
  for insert with check (user_id = auth.uid());

drop policy if exists "inquiry_reads_update_own" on public.inquiry_reads;
create policy "inquiry_reads_update_own" on public.inquiry_reads
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "inquiry_reads_delete_own_or_admin" on public.inquiry_reads;
create policy "inquiry_reads_delete_own_or_admin" on public.inquiry_reads
  for delete using (user_id = auth.uid() or public.is_admin());

-- consultation requests
drop policy if exists "consultations_select_participants" on public.consultation_requests;
create policy "consultations_select_participants" on public.consultation_requests
  for select using (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l where l.id = designer_id and l.user_id = auth.uid()
    )
  );

drop policy if exists "consultations_insert_client" on public.consultation_requests;
create policy "consultations_insert_client" on public.consultation_requests
  for insert with check (
    client_id = auth.uid()
    and status = 'Requested'
    and exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'client' and u.status = 'active'
    )
  );

drop policy if exists "consultations_update_participants" on public.consultation_requests;
create policy "consultations_update_participants" on public.consultation_requests
  for update using (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l where l.id = designer_id and l.user_id = auth.uid()
    )
  )
  with check (
    client_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.listings l where l.id = designer_id and l.user_id = auth.uid()
    )
  );

drop policy if exists "consultations_delete_admin" on public.consultation_requests;
create policy "consultations_delete_admin" on public.consultation_requests
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Media storage bucket + policies (studio covers, project images)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "vf_media_public_read" on storage.objects;
create policy "vf_media_public_read" on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists "vf_media_auth_insert" on storage.objects;
create policy "vf_media_auth_insert" on storage.objects
  for insert with check (
    bucket_id = 'media'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vf_media_owner_update" on storage.objects;
create policy "vf_media_owner_update" on storage.objects
  for update using (
    bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "vf_media_owner_delete" on storage.objects;
create policy "vf_media_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- 5. Realtime publication + replica identity
-- ---------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'users', 'listings', 'projects', 'inquiries', 'reviews', 'reports', 'activity_logs', 'site_visits',
    'newsletter_subscribers', 'inquiry_reads', 'consultation_requests'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

alter table public.listings replica identity full;
alter table public.projects replica identity full;
alter table public.inquiries replica identity full;
alter table public.reviews replica identity full;
alter table public.reports replica identity full;
alter table public.activity_logs replica identity full;
alter table public.site_visits replica identity full;
alter table public.newsletter_subscribers replica identity full;
alter table public.inquiry_reads replica identity full;
alter table public.consultation_requests replica identity full;

