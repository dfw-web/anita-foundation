import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase-env";
import type { Post, PostImage } from "./types";

export const POSTS_TAG = "posts";

const SELECT =
  "id, title, published, created_at, images:post_images(id, path, caption, width, height, position)";

// Reads as the public (anon) role, so Row Level Security only returns
// published posts, whatever this code asks for.
function publicClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function tidy(post: Post): Post {
  return {
    id: post.id,
    title: post.title,
    published: post.published,
    created_at: post.created_at,
    images: [...(post.images ?? [])]
      .sort((a: PostImage, b: PostImage) => a.position - b.position)
      .map((i) => ({ ...i })),
  };
}

export async function getPublishedPosts(limit?: number): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  if (!hasSupabase) return [];

  let query = publicClient()
    .from("posts")
    .select(SELECT)
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) {
    console.error("Could not load posts:", error.message);
    return [];
  }
  return (data as unknown as Post[]).map(tidy);
}

export async function getPublishedPost(id: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  if (!hasSupabase) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const { data, error } = await publicClient()
    .from("posts")
    .select(SELECT)
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (error) {
    console.error("Could not load post:", error.message);
    return null;
  }
  return data ? tidy(data as unknown as Post) : null;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}
