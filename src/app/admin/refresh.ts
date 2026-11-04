"use client";

import { browserClient } from "@/lib/supabase-browser";
import { refreshPublicPages } from "./actions";

/** Ask the server to show the latest posts on the public pages straight away. */
export async function refreshSite() {
  try {
    const { data } = await browserClient().auth.getSession();
    const token = data.session?.access_token;
    if (token) await refreshPublicPages(token);
  } catch {
    // Not fatal: the public pages also refresh by themselves within an hour.
  }
}
