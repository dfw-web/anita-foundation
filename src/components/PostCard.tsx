import Image from "next/image";
import Link from "next/link";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { imageUrl } from "@/lib/supabase-env";
import { coverOf, type Post } from "@/lib/types";
import { CalendarIcon } from "./Icons";

export function PostCard({ post }: { post: Post }) {
  const cover = coverOf(post);
  const eventDate = formalDate(post.event_date);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-sky/30 bg-white">
      {cover && (
        <div className="relative aspect-[4/3] bg-sky/10">
          <Image
            src={imageUrl(cover.image.path)}
            alt={cover.caption || post.title}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-contain"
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
        {eventDate && (
          <p className="mt-3 flex items-center gap-2 font-bold">
            <CalendarIcon size={20} className="shrink-0 text-sky" />
            <time dateTime={post.event_date!}>{eventDate}</time>
          </p>
        )}
        {post.about && <p className="mt-3 line-clamp-3">{post.about}</p>}
        <p className="mt-auto pt-4 text-[0.95rem]">
          Posted{" "}
          <time dateTime={post.created_at}>
            {formalDateFromTimestamp(post.created_at)}
          </time>
        </p>
      </div>
    </article>
  );
}
