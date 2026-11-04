-- Picture groups: several pictures shown together with ONE text under them.
-- A post has one or more groups; each group has one or more pictures.
-- Run once in Supabase > SQL Editor (role: postgres). Safe to run again.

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
