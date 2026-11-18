"use client";

import { useCallback, useEffect, useState } from "react";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { browserClient } from "@/lib/supabase-browser";
import { imageUrl } from "@/lib/supabase-env";
import {
  BUCKET,
  cardCover,
  coverStyles,
  pictureCount,
  selectPosts,
  tidyPost,
  type Post,
} from "@/lib/types";
import { videoThumbnail } from "@/lib/youtube";
import { refreshSite } from "./refresh";

export function MyPosts({
  onEdit,
  onNotice,
}: {
  onEdit: (post: Post) => void;
  onNotice: (msg: string) => void;
}) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const run = (select: string) =>
      browserClient().from("posts").select(select).order("created_at", { ascending: false });
    const { data, error } = await selectPosts(run);
    if (error) {
      setError("We could not load your posts. Please refresh the page.");
      return;
    }
    setPosts((data as unknown as Post[]).map(tidyPost));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  async function setPublished(post: Post, published: boolean) {
    setBusyId(post.id);
    const { error } = await browserClient()
      .from("posts")
      .update({ published })
      .eq("id", post.id);
    setBusyId(null);
    if (error) {
      onNotice("Something went wrong. Please try again.");
      return;
    }
    await refreshSite();
    onNotice(
      published
        ? `"${post.title}" is on the website again.`
        : `"${post.title}" is now hidden from the website. You can publish it again at any time.`,
    );
    load();
  }

  async function remove(post: Post) {
    const ok = window.confirm(
      `Delete "${post.title}" for ever? This removes the post and its pictures and cannot be undone.`,
    );
    if (!ok) return;
    setBusyId(post.id);
    const supabase = browserClient();
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (!error) {
      // Remove every picture file stored for this post.
      const { data: files } = await supabase.storage
        .from(BUCKET)
        .list(post.id, { limit: 1000 });
      if (files?.length) {
        await supabase.storage
          .from(BUCKET)
          .remove(files.map((f) => `${post.id}/${f.name}`));
      }
    }
    setBusyId(null);
    if (error) {
      onNotice("Something went wrong. The post was not deleted. Please try again.");
      return;
    }
    await refreshSite();
    onNotice(`"${post.title}" has been deleted.`);
    load();
  }

  if (error) return <p role="alert" className="text-lg font-bold">{error}</p>;
  if (!posts) return <p role="status" className="text-lg">Loading your posts…</p>;
  if (posts.length === 0) {
    return <p className="text-lg">There are no posts yet. Press “Add Post” to make one.</p>;
  }

  return (
    <ul className="space-y-5">
      {posts.map((post) => {
        const cover = cardCover(post);
        const count = pictureCount(post);
        const videoCount = post.videos.length;
        const busy = busyId === post.id;
        return (
          <li key={post.id} className="rounded-3xl border-2 border-sky/40 p-5">
            <div className="flex gap-4">
              {cover && (
                // Small staff-only thumbnail: a plain img keeps the dashboard light.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={
                    cover.kind === "image"
                      ? imageUrl(cover.image.path)
                      : videoThumbnail(cover.video.id)
                  }
                  alt={(cover.kind === "image" ? cover.caption : cover.video.caption) || post.title}
                  width={96}
                  height={96}
                  loading="lazy"
                  className="h-24 w-24 shrink-0 rounded-2xl bg-sky/10 object-cover"
                  style={
                    cover.kind !== "image"
                      ? undefined
                      : cover.image.is_poster
                        ? { objectFit: "contain" }
                        : { objectPosition: coverStyles(cover.adjust).image.objectPosition }
                  }
                />
              )}
              <div className="min-w-0">
                <h2 className="break-words text-xl">{post.title}</h2>
                {post.event_date && (
                  <p className="mt-1 font-bold">Date: {formalDate(post.event_date)}</p>
                )}
                <p className="mt-1">
                  Posted {formalDateFromTimestamp(post.created_at)}
                  {" · "}
                  {count} {count === 1 ? "picture" : "pictures"}
                  {videoCount > 0 && ` · ${videoCount} ${videoCount === 1 ? "video" : "videos"}`}
                </p>
                <p className="mt-1 font-bold">
                  {post.published ? "On the website" : "Hidden (not published)"}
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => onEdit(post)}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => setPublished(post, !post.published)}
              >
                {post.published ? "Unpublish" : "Publish again"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => remove(post)}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
