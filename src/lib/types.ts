import { tidyVideos, type PostVideo } from "./youtube";

export type { PostVideo } from "./youtube";

export type PostImage = {
  id: string;
  path: string;
  width: number;
  height: number;
  position: number;
  /** A flyer/poster: always shown whole, never cropped. */
  is_poster: boolean;
};

/** Several pictures shown together, with one text under them. */
export type PostGroup = {
  id: string;
  caption: string;
  position: number;
  images: PostImage[];
};

/**
 * How the cover is framed in the card. Only these numbers are saved; the
 * photo itself is never changed.
 * - zoom: 1 = the photo just fills the card, 2 = twice as close, …
 * - x, y: the focus point in percent (0 = left/top, 100 = right/bottom).
 *   That point of the photo stays at the same place in the card.
 */
export type CoverAdjust = { zoom: number; x: number; y: number };

export type Post = {
  id: string;
  title: string;
  /** Explanation written by staff; may be empty. */
  about: string;
  /** When the event happens, "YYYY-MM-DD", or null if no date was given. */
  event_date: string | null;
  published: boolean;
  created_at: string;
  groups: PostGroup[];
  /** YouTube videos, in order; may be empty. */
  videos: PostVideo[];
  /** The chosen cover picture; null means the first picture. */
  cover_image_id: string | null;
  /** How the cover is framed in the card, or null if never adjusted. */
  cover_adjust: CoverAdjust | null;
};

export const BUCKET = "post-images";

/** Shape of the cards on the site (width / height). */
export const CARD_ASPECT = 4 / 3;

/** Framing used when a cover was never adjusted: from the upper part, so heads aren't cut off. */
export const DEFAULT_ADJUST: CoverAdjust = { zoom: 1, x: 50, y: 30 };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

const BASE_COLUMNS = "id, title, about, event_date, published, created_at";
const IMAGE_COLUMNS = "id, path, width, height, position";
const select = (post: string, image: string) =>
  `${post}, groups:post_groups(id, caption, position, images:post_images(${image}))`;

/** Columns to fetch for a post, with its groups and their pictures. */
export const POST_SELECT = select(
  `${BASE_COLUMNS}, videos, cover_image_id, cover_zoom, cover_x, cover_y`,
  `${IMAGE_COLUMNS}, is_poster`,
);

/**
 * Smaller selections for a database where the newer migrations have not been
 * run yet, so the site keeps working (004 = videos, 005 = cover and posters).
 */
const OLDER_SELECTS = [
  select(`${BASE_COLUMNS}, videos`, IMAGE_COLUMNS),
  select(BASE_COLUMNS, IMAGE_COLUMNS),
];

type DbError = { code?: string; message?: string } | null;

/** True when Supabase says a column does not exist (a migration has not been run). */
export function isMissingColumn(error: DbError) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204"));
}

/**
 * Runs a posts query with POST_SELECT; if the database is missing newer
 * columns, tries again with the older selections.
 */
export async function selectPosts<T extends { data: unknown; error: DbError }>(
  run: (columns: string) => PromiseLike<T>,
): Promise<T> {
  let result = await run(POST_SELECT);
  for (const columns of OLDER_SELECTS) {
    if (!isMissingColumn(result.error)) break;
    result = await run(columns);
  }
  return result;
}

type RawImage = Omit<PostImage, "is_poster"> & { is_poster?: boolean | null };
type RawPost = Omit<Post, "groups" | "videos" | "cover_image_id" | "cover_adjust"> & {
  groups?: (Omit<PostGroup, "images"> & { images?: RawImage[] | null })[] | null;
  videos?: unknown;
  cover_image_id?: string | null;
  cover_zoom?: number | null;
  cover_x?: number | null;
  cover_y?: number | null;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function tidyAdjust(raw: RawPost): CoverAdjust | null {
  const { cover_zoom: zoom, cover_x: x, cover_y: y } = raw;
  if (typeof zoom !== "number" || typeof x !== "number" || typeof y !== "number") return null;
  return { zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM), x: clamp(x, 0, 100), y: clamp(y, 0, 100) };
}

/** Sorts groups and pictures into order and drops empty groups. */
export function tidyPost(raw: RawPost): Post {
  return {
    id: raw.id,
    title: raw.title,
    about: raw.about ?? "",
    event_date: raw.event_date ?? null,
    published: raw.published,
    created_at: raw.created_at,
    groups: [...(raw.groups ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((g) => ({
        id: g.id,
        caption: g.caption ?? "",
        position: g.position,
        images: [...(g.images ?? [])]
          .sort((a, b) => a.position - b.position)
          .map((i) => ({
            id: i.id,
            path: i.path,
            width: i.width,
            height: i.height,
            position: i.position,
            is_poster: Boolean(i.is_poster),
          })),
      }))
      .filter((g) => g.images.length > 0),
    videos: tidyVideos(raw.videos),
    cover_image_id: raw.cover_image_id ?? null,
    cover_adjust: tidyAdjust(raw),
  };
}

/**
 * The cover picture (chosen by staff, or else the first one), with the words
 * of its group and its saved framing (for cards and share previews).
 */
export function coverOf(post: Post) {
  const all = post.groups.flatMap((g) => g.images.map((image) => ({ image, caption: g.caption })));
  const chosen = post.cover_image_id
    ? all.find((c) => c.image.id === post.cover_image_id)
    : undefined;
  const cover = chosen ?? all[0];
  if (!cover) return null;
  return { ...cover, adjust: chosen ? post.cover_adjust : null };
}

export function pictureCount(post: Post) {
  return post.groups.reduce((n, g) => n + g.images.length, 0);
}

/** Picture for a post's card: its cover picture, or else its first video's thumbnail. */
export function cardCover(post: Post) {
  const cover = coverOf(post);
  if (cover) return { kind: "image" as const, ...cover };
  const video = post.videos[0];
  return video ? { kind: "video" as const, video } : null;
}

/**
 * CSS for showing a photo cropped to a frame with the given framing.
 * The photo fills the frame (object-fit: cover) with the focus point lined
 * up (object-position), then is zoomed around that same point, so the frame
 * is always fully covered, whatever the zoom and focus point.
 * Put `wrapper` on a box that fills the frame and `image` on the <img> in it.
 */
export function coverStyles(adjust: CoverAdjust | null) {
  const { zoom, x, y } = adjust ?? DEFAULT_ADJUST;
  return {
    wrapper: {
      transform: zoom !== 1 ? `scale(${zoom})` : undefined,
      transformOrigin: `${x}% ${y}%`,
    },
    image: { objectFit: "cover" as const, objectPosition: `${x}% ${y}%` },
  };
}
