"use client";

import { browserClient } from "@/lib/supabase-browser";
import { BUCKET, type Post } from "@/lib/types";
import { refreshSite } from "./refresh";

/**
 * Deletes posts for good: the posts, their picture groups and picture
 * records (removed with the post by the database, in one step), their
 * YouTube videos (stored on the post itself) and their photo files.
 *
 * Order matters so nothing is left half-deleted on the website:
 * 1. Find every photo file first (while the post still exists).
 * 2. Delete the posts in ONE database request. It either removes them all
 *    or none, so a failure leaves every post exactly as it was.
 * 3. Only then remove the photo files (tried twice). The post is already
 *    gone from the website by now, so a failure here can only leave unused
 *    files behind, never a broken post.
 * 4. Refresh Home and Updates so the posts disappear straight away.
 *
 * Row Level Security makes sure only signed-in staff can do any of this.
 */
export async function deletePosts(posts: Post[]): Promise<{ ok: boolean }> {
  if (posts.length === 0) return { ok: true };
  const supabase = browserClient();
  const ids = posts.map((p) => p.id);

  // 1. Every file: the ones the posts know about, plus anything else in each post's folder.
  const paths = new Set(posts.flatMap((p) => p.groups.flatMap((g) => g.images.map((i) => i.path))));
  for (const id of ids) {
    const { data: files } = await supabase.storage.from(BUCKET).list(id, { limit: 1000 });
    files?.forEach((f) => f.id && paths.add(`${id}/${f.name}`));
  }

  // 2. The posts (picture groups and picture records go with them).
  const { data: deleted, error } = await supabase.from("posts").delete().in("id", ids).select("id");
  if (error) {
    console.error("Could not delete posts:", error);
    return { ok: false };
  }
  // Nothing removed means the database refused (e.g. not on the staff list).
  if (!deleted || deleted.length === 0) return { ok: false };

  // 3. The photo files.
  if (paths.size) {
    const all = [...paths];
    let { error: fileError } = await supabase.storage.from(BUCKET).remove(all);
    if (fileError) ({ error: fileError } = await supabase.storage.from(BUCKET).remove(all));
    if (fileError) console.error("Some photo files could not be removed:", fileError);
  }

  // 4. Home and Updates.
  await refreshSite();
  return { ok: true };
}

export const DELETED_MESSAGE = "Post deleted.";
export const DELETE_FAILED_MESSAGE = "Couldn't delete the post. Please try again.";
