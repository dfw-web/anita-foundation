import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-env";
import { selectPosts, tidyPost, type Post } from "./types";

export const POSTS_TAG = "posts";

/**
 * How long the public pages may show cached posts. Kept short on purpose:
 * the dashboard clears the cache straight away, but changes made any other
 * way (e.g. directly in Supabase) must also show up quickly, so the list
 * never links to a post that no longer exists (or hides a new one).
 * At most ~1 minute old with steady traffic, never more than 5 minutes.
 */
const POSTS_CACHE = { stale: 30, revalidate: 60, expire: 300 };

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

  // Keeps working if a newer migration has not been run yet.
  const { data, error } = await selectPosts(run);
  if (error) {
    console.error("Could not load posts:", error.message);
    // Don't keep a failed load for hours (e.g. while Supabase is paused): try again soon.
    cacheLife("minutes");
    return [];
  }
  cacheLife(POSTS_CACHE);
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

  const { data, error } = await selectPosts(run);
  if (error) {
    console.error("Could not load post:", error.message);
    cacheLife("minutes");
    return null;
  }
  cacheLife(POSTS_CACHE);
  return data ? tidyPost(data as unknown as Post) : null;
}
