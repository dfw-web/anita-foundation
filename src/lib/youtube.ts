/** A YouTube video in a post. Only the 11-character video ID is stored. */
export type PostVideo = {
  id: string;
  caption: string;
};

const ID = /^[A-Za-z0-9_-]{11}$/;

export function isVideoId(id: unknown): id is string {
  return typeof id === "string" && ID.test(id);
}

/**
 * Finds the video ID in a YouTube link, or returns null if it isn't one.
 * Accepts youtube.com/watch?v=…, youtu.be/…, youtube.com/shorts/…,
 * /embed/…, /live/…, m. and music. addresses, links without "https://",
 * and links with extras such as &t=30s or ?si=….
 */
export function youTubeId(link: string): string | null {
  let text = link.trim();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | null = null;

  if (host === "youtu.be") {
    id = parts[0] ?? null;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v", "e"].includes(parts[0] ?? "")) id = parts[1] ?? null;
  }

  return isVideoId(id) ? id : null;
}

/** YouTube's thumbnail picture for a video (480×360, always available). */
export function videoThumbnail(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/** Privacy-friendly player address; autoplay because it only loads after a tap. */
export function videoEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}

/** Keeps only well-formed videos (protects pages from unexpected data). */
export function tidyVideos(raw: unknown): PostVideo[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((v) =>
    v && typeof v === "object" && isVideoId((v as PostVideo).id)
      ? [{ id: (v as PostVideo).id, caption: String((v as PostVideo).caption ?? "") }]
      : [],
  );
}
