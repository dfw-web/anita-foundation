"use client";

import { useCallback, useEffect, useState } from "react";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import { browserClient } from "@/lib/supabase-browser";
import { imageUrl } from "@/lib/supabase-env";
import {
  cardCover,
  coverStyles,
  pictureCount,
  selectPosts,
  tidyPost,
  type Post,
} from "@/lib/types";
import { TrashIcon } from "@/components/Icons";
import { videoThumbnail } from "@/lib/youtube";
import { ConfirmDelete } from "./ConfirmDelete";
import { DELETE_FAILED_MESSAGE, DELETED_MESSAGE, deletePosts } from "./deletePosts";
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
  // Posts ticked for "Delete selected".
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Posts waiting for "Yes, delete" in the confirmation box.
  const [confirming, setConfirming] = useState<Post[] | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  async function confirmDelete() {
    if (!confirming) return;
    setDeleting(true);
    const { ok } = await deletePosts(confirming);
    setDeleting(false);
    const count = confirming.length;
    setConfirming(null);
    if (!ok) {
      onNotice(DELETE_FAILED_MESSAGE);
      return;
    }
    setSelected(new Set());
    onNotice(count === 1 ? DELETED_MESSAGE : `${count} posts deleted.`);
    load();
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (error) return <p role="alert" className="text-lg font-bold">{error}</p>;
  if (!posts) return <p role="status" className="text-lg">Loading your posts…</p>;
  if (posts.length === 0) {
    return <p className="text-lg">There are no posts yet. Press “Add Post” to make one.</p>;
  }

  const chosen = posts.filter((p) => selected.has(p.id));
  const allTicked = chosen.length === posts.length;

  return (
    <div>
      {confirming && (
        <ConfirmDelete
          titles={confirming.map((p) => p.title)}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setConfirming(null)}
        />
      )}

      {posts.length > 1 && (
        <div className="mb-5 flex flex-col gap-3 rounded-3xl border-2 border-sky/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg">
            {chosen.length === 0
              ? "To delete several posts at once, tick them below."
              : `${chosen.length} ${chosen.length === 1 ? "post" : "posts"} ticked.`}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="btn btn-outline"
              disabled={deleting}
              onClick={() => setSelected(allTicked ? new Set() : new Set(posts.map((p) => p.id)))}
            >
              {allTicked ? "Untick all" : "Tick all"}
            </button>
            {chosen.length > 0 && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={() => setConfirming(chosen)}
              >
                <TrashIcon size={22} />
                Delete ticked ({chosen.length})
              </button>
            )}
          </div>
        </div>
      )}

    <ul className="space-y-5">
      {posts.map((post) => {
        const cover = cardCover(post);
        const count = pictureCount(post);
        const videoCount = post.videos.length;
        const busy = busyId === post.id || deleting;
        const ticked = selected.has(post.id);
        return (
          <li
            key={post.id}
            className={`rounded-3xl border-2 p-5 ${ticked ? "border-danger" : "border-sky/40"}`}
          >
            {posts.length > 1 && (
              <label className="-mx-2 -mt-2 mb-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-2 text-lg font-bold">
                <input
                  type="checkbox"
                  checked={ticked}
                  disabled={deleting}
                  onChange={() => toggle(post.id)}
                  className="h-6 w-6 shrink-0 accent-[var(--color-danger)]"
                />
                Tick to delete with others
              </label>
            )}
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
                className="btn btn-danger"
                disabled={busy}
                onClick={() => setConfirming([post])}
              >
                <TrashIcon size={22} />
                Delete
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => setPublished(post, !post.published)}
              >
                {post.published ? "Unpublish" : "Publish again"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
    </div>
  );
}
