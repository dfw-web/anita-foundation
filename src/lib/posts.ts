import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-env";
import {
  isMissingVideosColumn,
  POST_SELECT,
  POST_SELECT_WITHOUT_VIDEOS,
  tidyPost,
  type Post,
} from "./types";

export const POSTS_TAG = "posts";

// Reads as the public (anon) role, so Row Level Security only returns
// published posts, whatever this code asks for.
function publicClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getPublishedPosts(limit?: number): Promise<Post[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  if (!hasSupabase) {
    cacheLife("hours");
    return [];
  }

  const run = (select: string) => {
    let query = publicClient()
      .from("posts")
      .select(select)
      .eq("published", true)
      .order("created_at", { ascending: false });
    if (limit) query = query.limit(limit);
    return query;
  };

  let { data, error } = await run(POST_SELECT);
  // Keep the site working if the videos migration has not been run yet.
  if (isMissingVideosColumn(error)) ({ data, error } = await run(POST_SELECT_WITHOUT_VIDEOS));
  if (error) {
    console.error("Could not load posts:", error.message);
    // Don't keep a failed load for hours (e.g. while Supabase is paused): try again soon.
    cacheLife("minutes");
    return [];
  }
  cacheLife("hours");
  return (data as unknown as Post[]).map(tidyPost);
}

export async function getPublishedPost(id: string): Promise<Post | null> {
  "use cache";
  cacheTag(POSTS_TAG);
  if (!hasSupabase || !/^[0-9a-f-]{36}$/i.test(id)) {
    cacheLife("hours");
    return null;
  }

  const run = (select: string) =>
    publicClient().from("posts").select(select).eq("id", id).eq("published", true).maybeSingle();

  let { data, error } = await run(POST_SELECT);
  if (isMissingVideosColumn(error)) ({ data, error } = await run(POST_SELECT_WITHOUT_VIDEOS));
  if (error) {
    console.error("Could not load post:", error.message);
    cacheLife("minutes");
    return null;
  }
  cacheLife("hours");
  return data ? tidyPost(data as unknown as Post) : null;
}
