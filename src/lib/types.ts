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
  published: boolean;
  created_at: string;
  images: PostImage[];
};

export const BUCKET = "post-images";
