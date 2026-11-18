import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarIcon } from "@/components/Icons";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { getPublishedPost } from "@/lib/posts";
import { imageUrl } from "@/lib/supabase-env";
import { VideoPlayer } from "@/components/VideoPlayer";
import { coverOf, type PostGroup, type PostVideo } from "@/lib/types";
import { videoThumbnail } from "@/lib/youtube";

export async function generateMetadata(
  props: PageProps<"/updates/[id]">,
): Promise<Metadata> {
  const { id } = await props.params;
  const post = await getPublishedPost(id);
  if (!post) return { title: "Update not found", robots: { index: false } };
  const cover = coverOf(post);
  const video = post.videos[0];
  return {
    title: post.title,
    description: (post.about || cover?.caption || video?.caption || post.title).slice(0, 160),
    alternates: { canonical: `/updates/${post.id}` },
    openGraph: cover
      ? {
          images: [
            {
              url: imageUrl(cover.image.path),
              width: cover.image.width,
              height: cover.image.height,
            },
          ],
        }
      : video
        ? { images: [{ url: videoThumbnail(video.id), width: 480, height: 360 }] }
        : undefined,
  };
}

export default function UpdatePage(props: PageProps<"/updates/[id]">) {
  return (
    <Suspense
      fallback={<div className="mx-auto min-h-[60vh] max-w-3xl px-4 py-12" />}
    >
      <UpdateContent params={props.params} />
    </Suspense>
  );
}

async function UpdateContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPublishedPost(id);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href="/updates" className="font-semibold underline underline-offset-4">
        &larr; All updates
      </Link>
      <h1 className="mt-6 text-[2rem] sm:text-5xl">{post.title}</h1>
      {post.event_date && formalDate(post.event_date) && (
        <p className="mt-5 inline-flex items-center gap-3 rounded-2xl border-2 border-sky px-4 py-3 text-lg font-bold">
          <CalendarIcon className="shrink-0 text-sky" />
          <time dateTime={post.event_date}>{formalDate(post.event_date)}</time>
        </p>
      )}
      {post.about && (
        <p className="mt-6 whitespace-pre-line text-lg">{post.about}</p>
      )}
      <p className="mt-4 text-[0.95rem]">
        Posted{" "}
        <time dateTime={post.created_at}>
          {formalDateFromTimestamp(post.created_at)}
        </time>
      </p>

      <div className="mt-10 space-y-14">
        {post.videos.map((video, v) => (
          <Video
            key={`${video.id}-${v}`}
            video={video}
            title={
              post.videos.length > 1
                ? `${post.title} (video ${v + 1} of ${post.videos.length})`
                : post.title
            }
            first={v === 0}
          />
        ))}
        {post.groups.map((group, g) => (
          <PictureGroup
            key={group.id}
            group={group}
            title={post.title}
            first={g === 0 && post.videos.length === 0}
          />
        ))}
      </div>
    </article>
  );
}

function Video({
  video,
  title,
  first,
}: {
  video: PostVideo;
  title: string;
  first: boolean;
}) {
  return (
    <figure className={first ? undefined : "reveal"}>
      <VideoPlayer id={video.id} title={title} />
      {video.caption && (
        <figcaption className="mt-4 whitespace-pre-line text-lg">
          {video.caption}
        </figcaption>
      )}
    </figure>
  );
}

function PictureGroup({
  group,
  title,
  first,
}: {
  group: PostGroup;
  title: string;
  first: boolean;
}) {
  const count = group.images.length;
  const words = group.caption || title;
  const alt = (i: number) =>
    count > 1 ? `${words} (picture ${i + 1} of ${count})` : words;

  return (
    <figure className={first ? undefined : "reveal"}>
      {count === 1 ? (
        <div className="photo-frame rounded-3xl">
          <Image
            src={imageUrl(group.images[0].path)}
            alt={alt(0)}
            width={group.images[0].width}
            height={group.images[0].height}
            sizes="(min-width: 768px) 720px, 100vw"
            className="photo h-auto w-full"
            preload={first}
            loading={first ? undefined : "lazy"}
          />
        </div>
      ) : (
        <ul
          className={`grid grid-cols-2 gap-2 sm:gap-3 ${
            count === 2 || count === 4 ? "" : "md:grid-cols-3"
          }`}
        >
          {group.images.map((img, i) => (
            <li key={img.id}>
              <a
                href={imageUrl(img.path)}
                target="_blank"
                rel="noopener noreferrer"
                className="photo-frame block aspect-[4/5] rounded-2xl"
              >
                <Image
                  src={imageUrl(img.path)}
                  alt={alt(i)}
                  fill
                  sizes="(min-width: 768px) 240px, 50vw"
                  className="photo object-contain"
                  preload={first && i < 2}
                  loading={first && i < 2 ? undefined : "lazy"}
                />
                <span className="sr-only"> (opens the full-size picture in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {group.caption && (
        <figcaption className="mt-4 whitespace-pre-line text-lg">
          {group.caption}
        </figcaption>
      )}
    </figure>
  );
}
