export type PostImage = {
  id: string;
  path: string;
  caption: string;
  width: number;
  height: number;
  position: number;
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
  images: PostImage[];
};

export const BUCKET = "post-images";
