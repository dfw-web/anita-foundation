import { createClient } from "@supabase/supabase-js";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase-env";

/**
 * Visited once a day by a Vercel Cron Job (see vercel.json) so the free
 * Supabase project sees activity and is less likely to be paused.
 * It only reads one public post id, as the public (anon) role.
 */
export async function GET(request: Request) {
  // When CRON_SECRET is set in Vercel, only Vercel's scheduler may call this.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!hasSupabase) return Response.json({ ok: false, reason: "Supabase not configured" });

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.from("posts").select("id").limit(1);
  if (error) {
    console.error("Keep-alive could not reach Supabase:", error.message);
    return Response.json({ ok: false }, { status: 502 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
