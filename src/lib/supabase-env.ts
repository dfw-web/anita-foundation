export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Public web address of a photo stored in the post-images bucket. */
export function imageUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/post-images/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
