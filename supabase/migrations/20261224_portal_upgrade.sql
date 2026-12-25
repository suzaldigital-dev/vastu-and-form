-- Vastu & Form — portal upgrade (new project `vastu-and-form-portal` only)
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
