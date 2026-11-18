import Image from "next/image";
import Link from "next/link";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { imageUrl } from "@/lib/supabase-env";
import { cardCover, type Post } from "@/lib/types";
import { videoThumbnail } from "@/lib/youtube";
import { CalendarIcon, PlayIcon } from "./Icons";

export function PostCard({ post }: { post: Post }) {
  const cover = cardCover(post);
  const eventDate = formalDate(post.event_date);
  return (
    <article className="card group flex h-full flex-col rounded-3xl border-2 border-sky/30 bg-white">
      {cover?.kind === "image" && (
        <div className="photo-frame aspect-[4/3] rounded-t-[1.35rem]">
          <Image
            src={imageUrl(cover.image.path)}
            alt={cover.caption || post.title}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="photo object-contain"
            loading="lazy"
          />
        </div>
      )}
      {cover?.kind === "video" && (
        <div className="photo-frame aspect-[4/3] rounded-t-[1.35rem]">
          {/* YouTube thumbnails are 4:3 with black bands; this box crops the bands off. */}
          <div className="absolute top-1/2 left-1/2 aspect-[4/3] h-[133.4%] -translate-x-1/2 -translate-y-1/2">
            {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own thumbnail */}
            <img
              src={videoThumbnail(cover.video.id)}
              alt={cover.video.caption || post.title}
              width={480}
              height={360}
              loading="lazy"
              decoding="async"
              className="photo h-full w-full object-cover"
            />
          </div>
          <span className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-sky text-white shadow-md ring-2 ring-white">
            <PlayIcon size={20} className="translate-x-px" />
          </span>
          <span className="sr-only">(video)</span>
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
