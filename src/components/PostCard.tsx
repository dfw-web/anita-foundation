import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/posts";
import { imageUrl } from "@/lib/supabase-env";
import type { Post } from "@/lib/types";

export function PostCard({ post }: { post: Post }) {
  const cover = post.images[0];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-sky/30 bg-white">
      {cover && (
        <div className="relative aspect-[4/3] bg-sky/10">
          <Image
            src={imageUrl(cover.path)}
            alt={cover.caption || post.title}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
            loading="lazy"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl">
          <Link
            href={`/updates/${post.id}`}
            className="after:absolute after:inset-0 after:content-[''] group-hover:underline"
          >
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 text-[0.95rem]">
          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        </p>
        {post.images.length > 1 && (
          <p className="mt-1 text-[0.95rem]">{post.images.length} pictures</p>
        )}
      </div>
    </article>
  );
}
