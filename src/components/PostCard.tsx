import Image from "next/image";
import Link from "next/link";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { imageUrl } from "@/lib/supabase-env";
import { cardCover, coverStyles, type CoverAdjust, type Post } from "@/lib/types";
import { videoThumbnail } from "@/lib/youtube";
import { CalendarIcon, PlayIcon } from "./Icons";

/**
 * The cover picture in a card's shape. Photos are cropped with the framing
 * staff saved (or from the upper part, so heads aren't cut off); posters are
 * always shown whole on a pale sky-blue background, with a "Poster" label.
 */
export function CardPicture({
  src,
  alt,
  poster,
  adjust,
  preload = false,
}: {
  src: string;
  alt: string;
  poster: boolean;
  adjust: CoverAdjust | null;
  preload?: boolean;
}) {
  const zoom = poster ? 1 : (adjust?.zoom ?? 1);
  // Ask for a sharper file when zoomed in.
  const sizes = `(min-width: 1024px) ${Math.round(360 * zoom)}px, (min-width: 640px) ${Math.round(50 * zoom)}vw, ${Math.round(100 * zoom)}vw`;
  const styles = coverStyles(adjust);
  return (
    <div className="photo-frame aspect-[4/3] rounded-t-[1.35rem]">
      {poster ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="photo object-contain"
          preload={preload}
          loading={preload ? undefined : "lazy"}
        />
      ) : (
        <div className="absolute inset-0" style={styles.wrapper}>
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            className="photo"
            style={styles.image}
            preload={preload}
            loading={preload ? undefined : "lazy"}
          />
        </div>
      )}
      {poster && (
        <span className="absolute top-3 left-3 rounded-full bg-sky px-3 py-1 text-[0.95rem] font-bold text-white shadow-md ring-2 ring-white">
          Poster
        </span>
      )}
    </div>
  );
}

export function PostCard({ post }: { post: Post }) {
  const cover = cardCover(post);
  const eventDate = formalDate(post.event_date);
  return (
    <article className="card group flex h-full flex-col rounded-3xl border-2 border-sky/30 bg-white">
      {cover?.kind === "image" && (
        <CardPicture
          src={imageUrl(cover.image.path)}
          alt={cover.caption || post.title}
          poster={cover.image.is_poster}
          adjust={cover.adjust}
        />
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
