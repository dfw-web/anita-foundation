-- YouTube videos in posts.
-- Each post gets a "videos" list, for example:
--   [{"id": "dQw4w9WgXcQ", "caption": "Our choir on Sunday"}]
-- Only the 11-character YouTube video ID is stored, never the full link.
--
-- The list lives on the posts table itself, so it is protected by the same
-- Row Level Security as posts: the public can read videos of published posts,
-- and only staff can add, change or remove them.
--
-- Run once in Supabase > SQL Editor (role: postgres). Safe to run again.

alter table public.posts
  add column if not exists videos jsonb not null default '[]'::jsonb;

-- Checks every item is {"id": <11-character YouTube ID>, "caption": <text up to 2000 characters>}.
create or replace function public.valid_post_videos(v jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(v) = 'array'
    and jsonb_array_length(v) <= 20
    and not exists (
      select 1
      from jsonb_array_elements(v) as item
      where jsonb_typeof(item) <> 'object'
         or coalesce(jsonb_typeof(item -> 'id'), '') <> 'string'
         or coalesce(item ->> 'id', '') !~ '^[A-Za-z0-9_-]{11}$'
         or jsonb_typeof(coalesce(item -> 'caption', '""'::jsonb)) <> 'string'
         or char_length(coalesce(item ->> 'caption', '')) > 2000
    );
$$;

alter table public.posts drop constraint if exists posts_videos_valid;
alter table public.posts
  add constraint posts_videos_valid check (public.valid_post_videos(videos));
