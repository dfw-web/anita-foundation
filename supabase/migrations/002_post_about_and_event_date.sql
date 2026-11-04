-- Adds "About" (explanation) and "Date" (when it will happen) to posts.
-- Run once in Supabase > SQL Editor. Safe to run again.
alter table public.posts
  add column if not exists about text not null default '',
  add column if not exists event_date date;

alter table public.posts drop constraint if exists posts_about_length;
alter table public.posts
  add constraint posts_about_length check (char_length(about) <= 5000);
