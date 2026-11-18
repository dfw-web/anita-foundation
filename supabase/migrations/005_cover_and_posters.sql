-- Cover photo, cover adjustment and posters.
--
-- posts.cover_image_id  which picture is the cover (cards, Home page, share previews).
--                       Empty means "the first picture".
-- posts.cover_zoom/x/y  how the cover is framed in the card: zoom (1 = no zoom)
--                       and the focus point in percent (0-100, left->right, top->bottom).
--                       All empty means "not adjusted". Only these numbers are saved,
--                       so the original photo is never changed.
-- post_images.is_poster a flyer/poster: always shown whole, never cropped.
--
-- Picture order already lives in post_groups.position and post_images.position.
--
-- These are new columns on the posts and post_images tables, so they are
-- protected by the same Row Level Security as before: the public can read
-- published posts, and only staff can change them.
--
-- Run once in Supabase > SQL Editor (role: postgres). Safe to run again.

alter table public.posts
  add column if not exists cover_image_id uuid references public.post_images (id) on delete set null,
  add column if not exists cover_zoom real,
  add column if not exists cover_x real,
  add column if not exists cover_y real;

alter table public.posts drop constraint if exists posts_cover_adjust_valid;
alter table public.posts
  add constraint posts_cover_adjust_valid check (
    (cover_zoom is null and cover_x is null and cover_y is null)
    or (
      cover_zoom between 1 and 4
      and cover_x between 0 and 100
      and cover_y between 0 and 100
    )
  );

alter table public.post_images
  add column if not exists is_poster boolean not null default false;

-- Existing posts: the first picture becomes the cover, with no adjustment.
update public.posts p
set cover_image_id = (
  select i.id
  from public.post_images i
  left join public.post_groups g on g.id = i.group_id
  where i.post_id = p.id
  order by g.position nulls last, i.position, i.created_at
  limit 1
)
where p.cover_image_id is null;
