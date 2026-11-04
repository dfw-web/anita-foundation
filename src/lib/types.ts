export type PostImage = {
  id: string;
  path: string;
  width: number;
  height: number;
  position: number;
};

/** Several pictures shown together, with one text under them. */
export type PostGroup = {
  id: string;
  caption: string;
  position: number;
  images: PostImage[];
};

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
};

export const BUCKET = "post-images";

/** Columns to fetch for a post, with its groups and their pictures. */
export const POST_SELECT =
  "id, title, about, event_date, published, created_at, groups:post_groups(id, caption, position, images:post_images(id, path, width, height, position))";

type RawPost = Omit<Post, "groups"> & { groups?: PostGroup[] | null };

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
          .map((i) => ({ id: i.id, path: i.path, width: i.width, height: i.height, position: i.position })),
      }))
      .filter((g) => g.images.length > 0),
  };
}

/** First picture of the post, with the words of its group (for cards and previews). */
export function coverOf(post: Post) {
  const group = post.groups[0];
  const image = group?.images[0];
  return image ? { image, caption: group.caption } : null;
}

export function pictureCount(post: Post) {
  return post.groups.reduce((n, g) => n + g.images.length, 0);
}
