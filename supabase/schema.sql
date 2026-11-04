-- Anita Puzenyui Foundation: database tables, security policies and photo storage.
-- Run this whole file once in Supabase > SQL Editor > New query > Run.
-- It is safe to run again: it drops and re-creates its own policies.

-- ---------------------------------------------------------------------------
-- 1. Staff list
-- Only people listed here can manage posts, even if someone else somehow
-- creates an account. Add a staff member with:
--   insert into public.staff (user_id) select id from auth.users where email = 'name@example.com';
-- ---------------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.staff enable row level security;

-- Returns true when the person making the request is on the staff list.
-- security definer lets it read the staff table without exposing that table.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

drop policy if exists "Staff can see their own staff row" on public.staff;
create policy "Staff can see their own staff row"
  on public.staff for select
  to authenticated
  using (user_id = (select auth.uid()));
-- No insert/update/delete policies: staff are only added from the SQL Editor.

-- ---------------------------------------------------------------------------
-- 2. Posts (updates)
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 200),
  about        text not null default '' check (char_length(about) <= 5000),
  event_date   date,                    -- optional: when the event happens
  published    boolean not null default true,
  author_id    uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- For projects created before "about" and "event_date" existed.
alter table public.posts add column if not exists about text not null default '';
alter table public.posts add column if not exists event_date date;

create index if not exists posts_published_created_idx
  on public.posts (published, created_at desc);

alter table public.posts enable row level security;

drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts for select
  to anon, authenticated
  using (published = true or (select public.is_staff()));

drop policy if exists "Staff can create posts" on public.posts;
create policy "Staff can create posts"
  on public.posts for insert
  to authenticated
  with check ((select public.is_staff()));

drop policy if exists "Staff can edit posts" on public.posts;
create policy "Staff can edit posts"
  on public.posts for update
  to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

drop policy if exists "Staff can delete posts" on public.posts;
create policy "Staff can delete posts"
  on public.posts for delete
  to authenticated
  using ((select public.is_staff()));

-- Keep updated_at current on every edit.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at
  before update on public.posts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Pictures in each post, with the words written under each one
-- ---------------------------------------------------------------------------
create table if not exists public.post_images (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  path        text not null,           -- file path inside the "post-images" bucket
  caption     text not null default '' check (char_length(caption) <= 2000),
  width       integer not null check (width > 0),
  height      integer not null check (height > 0),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists post_images_post_idx
  on public.post_images (post_id, position);

alter table public.post_images enable row level security;

drop policy if exists "Public can read pictures of published posts" on public.post_images;
create policy "Public can read pictures of published posts"
  on public.post_images for select
  to anon, authenticated
  using (
    (select public.is_staff())
    or exists (
      select 1 from public.posts p
      where p.id = post_images.post_id and p.published = true
    )
  );

drop policy if exists "Staff can add pictures" on public.post_images;
create policy "Staff can add pictures"
  on public.post_images for insert
  to authenticated
  with check ((select public.is_staff()));

drop policy if exists "Staff can edit pictures" on public.post_images;
create policy "Staff can edit pictures"
  on public.post_images for update
  to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

drop policy if exists "Staff can delete pictures" on public.post_images;
create policy "Staff can delete pictures"
  on public.post_images for delete
  to authenticated
  using ((select public.is_staff()));

-- ---------------------------------------------------------------------------
-- 4. Photo storage bucket
-- Public bucket so photos load quickly on the website; only staff can
-- upload, replace or delete. Limited to 5 MB WebP/JPEG/PNG files.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Staff can upload post images" on storage.objects;
create policy "Staff can upload post images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'post-images' and (select public.is_staff()));

drop policy if exists "Staff can update post images" on storage.objects;
create policy "Staff can update post images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'post-images' and (select public.is_staff()));

drop policy if exists "Staff can delete post images" on storage.objects;
create policy "Staff can delete post images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'post-images' and (select public.is_staff()));

-- Staff need to list files in the bucket to delete them; the public does not.
drop policy if exists "Staff can list post images" on storage.objects;
create policy "Staff can list post images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'post-images' and (select public.is_staff()));

-- ---------------------------------------------------------------------------
-- 5. Picture groups (also in migrations/003_picture_groups.sql)
-- ---------------------------------------------------------------------------

create table if not exists public.post_groups (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  caption     text not null default '' check (char_length(caption) <= 5000),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists post_groups_post_idx
  on public.post_groups (post_id, position);

alter table public.post_images
  add column if not exists group_id uuid references public.post_groups (id) on delete cascade;

create index if not exists post_images_group_idx
  on public.post_images (group_id, position);

-- Move any pictures saved before groups existed into a group of their own,
-- keeping the words that were under them.
insert into public.post_groups (id, post_id, caption, position)
select gen_random_uuid(), i.post_id, i.caption, i.position
from public.post_images i
where i.group_id is null;

update public.post_images i
set group_id = g.id, position = 0
from public.post_groups g
where i.group_id is null
  and g.post_id = i.post_id
  and g.position = i.position
  and g.caption = i.caption;

-- Row Level Security: same rules as posts and pictures.
alter table public.post_groups enable row level security;

drop policy if exists "Public can read groups of published posts" on public.post_groups;
create policy "Public can read groups of published posts"
  on public.post_groups for select
  to anon, authenticated
  using (
    (select public.is_staff())
    or exists (
      select 1 from public.posts p
      where p.id = post_groups.post_id and p.published = true
    )
  );

drop policy if exists "Staff can add groups" on public.post_groups;
create policy "Staff can add groups"
  on public.post_groups for insert
  to authenticated
  with check ((select public.is_staff()));

drop policy if exists "Staff can edit groups" on public.post_groups;
create policy "Staff can edit groups"
  on public.post_groups for update
  to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

drop policy if exists "Staff can delete groups" on public.post_groups;
create policy "Staff can delete groups"
  on public.post_groups for delete
  to authenticated
  using ((select public.is_staff()));
