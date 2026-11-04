"use server";

import { createClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { POSTS_TAG } from "@/lib/posts";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-env";

/**
 * Called by the admin dashboard after staff publish, edit, unpublish or
 * delete a post, so the public pages show the change straight away.
 * Only signed-in staff can trigger it.
 */
export async function refreshPublicPages(accessToken: string) {
  if (!accessToken) return { ok: false };

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  const { data: userData, error } = await supabase.auth.getUser(accessToken);
  if (error || !userData.user) return { ok: false };

  const { data: isStaff } = await supabase.rpc("is_staff");
  if (!isStaff) return { ok: false };

  updateTag(POSTS_TAG);
  return { ok: true };
}
