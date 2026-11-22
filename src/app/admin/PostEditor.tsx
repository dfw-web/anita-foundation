"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { formalDate } from "@/lib/dates";
import { ACCEPTED_PICTURES, resizeImage } from "@/lib/resize-image";
import { browserClient } from "@/lib/supabase-browser";
import { imageUrl } from "@/lib/supabase-env";
import { BUCKET, isMissingColumn, type CoverAdjust, type Post } from "@/lib/types";
import { videoThumbnail, youTubeId } from "@/lib/youtube";
import { TrashIcon } from "@/components/Icons";
import { refreshSite } from "./refresh";
import { ConfirmDelete } from "./ConfirmDelete";
import { CoverAdjuster, CoverPreview } from "./CoverAdjuster";
import { DELETE_FAILED_MESSAGE, DELETED_MESSAGE, deletePosts } from "./deletePosts";
import { inputClass } from "./ui";

/** A picture being edited. `key` is also its database id (new ones get it when saved). */
type Pic =
  | {
      kind: "existing";
      key: string;
      id: string;
      path: string;
      width: number;
      height: number;
      preview: string;
      poster: boolean;
    }
  | {
      kind: "new";
      key: string;
      poster: boolean;
      blob: Blob;
      extension: string;
      width: number;
      height: number;
      preview: string;
    };

type Group = {
  key: string;
  /** Set when the group is already saved in the database. */
  id?: string;
  caption: string;
  pics: Pic[];
};

/** A video being edited: the link as typed, plus the words under it. */
type VideoField = {
  key: string;
  link: string;
  caption: string;
};

const MAX_PICTURES = 40;
const MAX_VIDEOS = 20;
const BAD_LINK =
  "This doesn't look like a YouTube link. Please copy the link from YouTube and paste it again.";

function emptyVideo(): VideoField {
  return { key: crypto.randomUUID(), link: "", caption: "" };
}

function videosFromPost(post?: Post): VideoField[] {
  const saved =
    post?.videos.map((v) => ({
      key: crypto.randomUUID(),
      link: `https://www.youtube.com/watch?v=${v.id}`,
      caption: v.caption,
    })) ?? [];
  return saved.length ? saved : [emptyVideo()];
}
const NEW_GROUP = "__new__";

/** Moves a picture to another place in its group. */
function reorder(groups: Group[], groupKey: string, picKey: string, to: number): Group[] {
  return groups.map((g) => {
    if (g.key !== groupKey) return g;
    const from = g.pics.findIndex((p) => p.key === picKey);
    const target = Math.max(0, Math.min(g.pics.length - 1, to));
    if (from < 0 || from === target) return g;
    const pics = [...g.pics];
    const [pic] = pics.splice(from, 1);
    pics.splice(target, 0, pic);
    return { ...g, pics };
  });
}

function groupsFromPost(post?: Post): Group[] {
  return (
    post?.groups.map((g) => ({
      key: g.id,
      id: g.id,
      caption: g.caption,
      pics: g.images.map((i) => ({
        kind: "existing" as const,
        key: i.id,
        id: i.id,
        path: i.path,
        width: i.width,
        height: i.height,
        preview: imageUrl(i.path),
        poster: i.is_poster,
      })),
    })) ?? []
  );
}

export function PostEditor({
  post,
  onDone,
  onCancel,
}: {
  post?: Post;
  onDone: (message: string) => void;
  onCancel?: () => void;
}) {
  const editing = Boolean(post);
  const [title, setTitle] = useState(post?.title ?? "");
  const [about, setAbout] = useState(post?.about ?? "");
  const [eventDate, setEventDate] = useState(post?.event_date ?? "");
  const [groups, setGroups] = useState<Group[]>(() => groupsFromPost(post));
  const [videos, setVideos] = useState<VideoField[]>(() => videosFromPost(post));
  // The cover: the chosen picture (by key) and how it is framed in the card.
  const [coverKey, setCoverKey] = useState<string | null>(
    () => post?.cover_image_id ?? post?.groups[0]?.images[0]?.id ?? null,
  );
  const [adjust, setAdjust] = useState<CoverAdjust | null>(() =>
    post?.cover_image_id ? post.cover_adjust : null,
  );
  const [adjusting, setAdjusting] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [preparing, setPreparing] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const addTarget = useRef<string>(NEW_GROUP);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = Boolean(preparing || progress || deleting);

  async function deleteThisPost() {
    if (!post) return;
    setDeleting(true);
    setError("");
    const { ok } = await deletePosts([post]);
    setDeleting(false);
    setConfirmingDelete(false);
    if (ok) onDone(DELETED_MESSAGE);
    else setError(DELETE_FAILED_MESSAGE);
  }
  const totalPictures = groups.reduce((n, g) => n + g.pics.length, 0);
  const full = totalPictures >= MAX_PICTURES;
  const allPics = groups.flatMap((g) => g.pics);
  // The chosen cover, or the first picture if it was removed.
  const coverPic = allPics.find((p) => p.key === coverKey) ?? allPics[0];
  const coverAdjust = coverPic && coverPic.key === coverKey && !coverPic.poster ? adjust : null;

  // Free the memory used by picture previews when leaving the page.
  const groupsRef = useRef(groups);
  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);
  useEffect(
    () => () =>
      groupsRef.current.forEach((g) =>
        g.pics.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.preview)),
      ),
    [],
  );

  function pickPictures(target: string) {
    addTarget.current = target;
    fileInput.current?.click();
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const target = addTarget.current;
    setError("");
    const room = MAX_PICTURES - totalPictures;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    const notes: string[] = [];
    if (files.length > room) {
      notes.push(`One post can have up to ${MAX_PICTURES} pictures.`);
    }

    const added: Pic[] = [];
    let failed = 0;
    for (let n = 0; n < chosen.length; n++) {
      setPreparing(`Preparing picture ${n + 1} of ${chosen.length}…`);
      try {
        const r = await resizeImage(chosen[n]);
        added.push({
          kind: "new",
          key: crypto.randomUUID(),
          blob: r.blob,
          extension: r.extension,
          width: r.width,
          height: r.height,
          preview: URL.createObjectURL(r.blob),
          poster: false,
        });
      } catch (e) {
        console.error("Could not prepare picture", chosen[n].name, e);
        failed++;
      }
    }
    if (fileInput.current) fileInput.current.value = "";
    setPreparing("");

    if (added.length) {
      // The first picture added to a post becomes its cover.
      if (!allPics.some((p) => p.key === coverKey)) {
        setCoverKey(added[0].key);
        setAdjust(null);
      }
      setGroups((prev) =>
        target === NEW_GROUP || !prev.some((g) => g.key === target)
          ? [...prev, { key: crypto.randomUUID(), caption: "", pics: added }]
          : prev.map((g) =>
              g.key === target ? { ...g, pics: [...g.pics, ...added] } : g,
            ),
      );
    }
    if (failed) {
      notes.push(
        `${failed === 1 ? "One picture" : `${failed} pictures`} could not be opened. The file may be damaged or not a picture. Please try another one.`,
      );
    }
    if (notes.length) setError(notes.join(" "));
  }

  function setCaption(key: string, caption: string) {
    setGroups((prev) => prev.map((g) => (g.key === key ? { ...g, caption } : g)));
  }

  function moveGroup(index: number, by: -1 | 1) {
    setGroups((prev) => {
      const next = [...prev];
      const [g] = next.splice(index, 1);
      next.splice(index + by, 0, g);
      return next;
    });
  }

  function removeGroup(key: string, number: number) {
    const group = groups.find((g) => g.key === key);
    if (
      group &&
      group.pics.length > 0 &&
      !window.confirm(`Remove group ${number} and its ${group.pics.length} picture(s)?`)
    ) {
      return;
    }
    group?.pics.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.preview));
    setGroups((prev) => prev.filter((g) => g.key !== key));
  }

  function setAsCover(key: string) {
    setCoverKey(key);
    setAdjust(null);
  }

  function setPoster(groupKey: string, picKey: string, poster: boolean) {
    setGroups((prev) =>
      prev.map((g) =>
        g.key === groupKey
          ? { ...g, pics: g.pics.map((p) => (p.key === picKey ? { ...p, poster } : p)) }
          : g,
      ),
    );
  }

  function movePic(groupKey: string, picKey: string, to: number) {
    setGroups((prev) => reorder(prev, groupKey, picKey, to));
  }

  // While a picture is being dragged, follow the finger/mouse over the whole
  // page (the tile itself moves around, so it can't track the pointer).
  useEffect(() => {
    if (!dragKey) return;
    const onMove = (e: PointerEvent) => {
      const over = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>("[data-pic]");
      const dragged = document.querySelector<HTMLElement>(`[data-pic="${dragKey}"]`);
      if (!over || !dragged || over === dragged) return;
      if (over.dataset.group !== dragged.dataset.group) return;
      setGroups((prev) =>
        reorder(prev, dragged.dataset.group!, dragKey, Number(over.dataset.index)),
      );
    };
    const onEnd = () => setDragKey(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [dragKey]);

  function removePic(groupKey: string, picKey: string) {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.key !== groupKey) return g;
        const pic = g.pics.find((p) => p.key === picKey);
        if (pic?.kind === "new") URL.revokeObjectURL(pic.preview);
        return { ...g, pics: g.pics.filter((p) => p.key !== picKey) };
      }),
    );
  }

  function setVideo(key: string, change: Partial<Omit<VideoField, "key">>) {
    setVideos((prev) => prev.map((v) => (v.key === key ? { ...v, ...change } : v)));
  }

  function removeVideo(key: string) {
    setVideos((prev) => {
      const next = prev.filter((v) => v.key !== key);
      return next.length ? next : [emptyVideo()];
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Please write a title.");
      return;
    }
    const emptyWithWords = groups.findIndex((g) => g.pics.length === 0 && g.caption.trim());
    if (emptyWithWords >= 0) {
      setError(
        `Group ${emptyWithWords + 1} has words but no pictures. Add pictures to it or remove the group.`,
      );
      return;
    }
    const badVideo = videos.findIndex((v) => v.link.trim() && !youTubeId(v.link));
    if (badVideo >= 0) {
      setError(videos.length > 1 ? `Video ${badVideo + 1}: ${BAD_LINK}` : BAD_LINK);
      return;
    }
    const wordsNoLink = videos.findIndex((v) => !v.link.trim() && v.caption.trim());
    if (wordsNoLink >= 0) {
      setError(
        `${videos.length > 1 ? `Video ${wordsNoLink + 1}` : "The video"} has words but no link. Paste a YouTube link or remove the words.`,
      );
      return;
    }
    const finalVideos = videos.flatMap((v) => {
      const id = youTubeId(v.link);
      return id ? [{ id, caption: v.caption.trim() }] : [];
    });
    const finalGroups = groups.filter((g) => g.pics.length > 0);
    if (finalGroups.length === 0 && finalVideos.length === 0) {
      setError("Please add at least one picture or video.");
      return;
    }

    const fields = {
      title: cleanTitle,
      about: about.trim(),
      event_date: formalDate(eventDate) ? eventDate : null,
      // Only send videos when there are some (or some were removed), so posts
      // without videos still save before the videos migration has been run.
      ...(finalVideos.length || post?.videos.length ? { videos: finalVideos } : {}),
    };

    const supabase = browserClient();
    const uploaded: string[] = [];
    let createdId: string | null = null;
    let rowsSaved = false;

    try {
      // 1. Create the post (hidden until everything is uploaded) or update it.
      let postId: string;
      if (post) {
        postId = post.id;
        setProgress("Saving…");
        const { error } = await supabase.from("posts").update(fields).eq("id", postId);
        if (error) throw error;
      } else {
        setProgress("Starting…");
        const { data, error } = await supabase
          .from("posts")
          .insert({ ...fields, published: false })
          .select("id")
          .single();
        if (error) throw error;
        postId = data.id;
        createdId = postId;
      }

      // 2. Upload the new pictures.
      const newPics = finalGroups.flatMap((g) => g.pics.filter((p) => p.kind === "new"));
      const pathOf = new Map<string, string>();
      for (let n = 0; n < newPics.length; n++) {
        const pic = newPics[n];
        if (pic.kind !== "new") continue;
        setProgress(`Uploading picture ${n + 1} of ${newPics.length}…`);
        const path = `${postId}/${crypto.randomUUID()}.${pic.extension}`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, pic.blob, {
          contentType: pic.blob.type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw error;
        uploaded.push(path);
        pathOf.set(pic.key, path);
      }

      setProgress("Saving…");

      // 3. When editing: take out groups and pictures that were removed.
      if (post) {
        const keptGroupIds = new Set(finalGroups.flatMap((g) => (g.id ? [g.id] : [])));
        const keptPicIds = new Set(
          finalGroups.flatMap((g) => g.pics.flatMap((p) => (p.kind === "existing" ? [p.id] : []))),
        );
        const removedGroups = post.groups.filter((g) => !keptGroupIds.has(g.id));
        const removedPics = post.groups
          .flatMap((g) => g.images)
          .filter((i) => !keptPicIds.has(i.id));

        if (removedPics.length) {
          const { error } = await supabase
            .from("post_images")
            .delete()
            .in("id", removedPics.map((i) => i.id));
          if (error) throw error;
        }
        if (removedGroups.length) {
          const { error } = await supabase
            .from("post_groups")
            .delete()
            .in("id", removedGroups.map((g) => g.id));
          if (error) throw error;
        }
        if (removedPics.length) {
          await supabase.storage.from(BUCKET).remove(removedPics.map((i) => i.path));
        }
      }

      // 4. Save groups (words and order), then pictures (order).
      const groupIds = new Map<string, string>();
      for (const [position, g] of finalGroups.entries()) {
        if (g.id) {
          groupIds.set(g.key, g.id);
          const { error } = await supabase
            .from("post_groups")
            .update({ caption: g.caption.trim(), position })
            .eq("id", g.id);
          if (error) throw error;
        } else {
          const id = crypto.randomUUID();
          groupIds.set(g.key, id);
          const { error } = await supabase
            .from("post_groups")
            .insert({ id, post_id: postId, caption: g.caption.trim(), position });
          if (error) throw error;
        }
      }

      const newRows = [];
      for (const g of finalGroups) {
        const groupId = groupIds.get(g.key)!;
        for (const [position, p] of g.pics.entries()) {
          if (p.kind === "existing") {
            const { error } = await supabase
              .from("post_images")
              .update({ position, group_id: groupId, is_poster: p.poster })
              .eq("id", p.id);
            if (error) throw error;
          } else {
            newRows.push({
              id: p.key,
              is_poster: p.poster,
              post_id: postId,
              group_id: groupId,
              path: pathOf.get(p.key)!,
              caption: "",
              width: p.width,
              height: p.height,
              position,
            });
          }
        }
      }
      if (newRows.length) {
        const { error } = await supabase.from("post_images").insert(newRows);
        if (error) throw error;
      }
      rowsSaved = true;

      // 5. Save the cover (now that its picture is saved) and put a new post on the website.
      const cover = finalGroups.flatMap((g) => g.pics).find((p) => p.key === coverPic?.key)
        ?? finalGroups[0]?.pics[0];
      const framing = cover && cover.key === coverPic?.key ? coverAdjust : null;
      {
        const { error } = await supabase
          .from("posts")
          .update({
            cover_image_id: cover?.key ?? null,
            cover_zoom: framing?.zoom ?? null,
            cover_x: framing?.x ?? null,
            cover_y: framing?.y ?? null,
            ...(post ? {} : { published: true }),
          })
          .eq("id", postId);
        if (error) throw error;
      }

      await refreshSite();
      groups.forEach((g) =>
        g.pics.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.preview)),
      );
      setProgress("");
      onDone(
        post
          ? `Your changes to "${cleanTitle}" are saved.`
          : `"${cleanTitle}" is now on the website.`,
      );
    } catch (err) {
      console.error(err);
      const needsMigration = isMissingColumn(err as { code?: string; message?: string });
      // Tidy up so nothing half-made is left behind.
      if (createdId) {
        if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded);
        await supabase.from("posts").delete().eq("id", createdId);
      } else if (!rowsSaved && uploaded.length) {
        await supabase.storage.from(BUCKET).remove(uploaded);
      }
      setProgress("");
      setError(
        needsMigration
          ? "This can't be saved yet because the database needs an update (the files in supabase/migrations). Please ask the website manager. The post was not saved."
          : "Something went wrong and the post was not saved. Please check your internet connection and press the button again.",
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <h2 className="text-2xl sm:text-3xl">{editing ? "Edit post" : "Add a new post"}</h2>

      <div>
        <label htmlFor="post-title" className="text-lg font-bold">
          Title
        </label>
        <input
          id="post-title"
          type="text"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
          required
        />
      </div>

      <div>
        <label htmlFor="post-about" className="text-lg font-bold">
          About
        </label>
        <p id="post-about-hint" className="mt-1">
          Explain what this post is about. You can leave this empty.
        </p>
        <textarea
          id="post-about"
          aria-describedby="post-about-hint"
          value={about}
          rows={6}
          maxLength={5000}
          onChange={(e) => setAbout(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="post-date" className="text-lg font-bold">
          Date
        </label>
        <p id="post-date-hint" className="mt-1">
          When will it happen? Choose the date, or leave it empty if there is
          no date.
        </p>
        <input
          id="post-date"
          type="date"
          aria-describedby="post-date-hint post-date-preview"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          className={`${inputClass} sm:max-w-xs`}
        />
        <p id="post-date-preview" className="mt-2 font-bold" aria-live="polite">
          {formalDate(eventDate)
            ? `On the website this will show as: ${formalDate(eventDate)}`
            : ""}
        </p>
        {eventDate && (
          <button
            type="button"
            className="btn btn-outline mt-2"
            disabled={busy}
            onClick={() => setEventDate("")}
          >
            Remove date
          </button>
        )}
      </div>

      <div>
        <p className="text-lg font-bold">Pictures</p>
        <p className="mt-1">
          Press “Add pictures” and choose one picture, or several at once.
          Pictures chosen together form a group, and the words you write go
          under the whole group. One picture on its own is fine. You can add
          more groups if you like. Any picture type works, including iPhone
          photos.
        </p>
        <p className="mt-2">
          To change the order, hold the <span className="font-bold">⠿ handle</span> on
          a picture and drag it. Tick <span className="font-bold">Poster</span> for
          flyers, so they are always shown whole. A post with a video doesn’t
          need pictures.
        </p>

        {groups.length > 0 && (
          <ol className="mt-5 space-y-6">
            {groups.map((g, index) => (
              <li key={g.key} className="rounded-3xl border-2 border-sky/40 p-4 sm:p-5">
                <h3 className="text-xl">
                  Group {index + 1}{" "}
                  <span className="font-sans text-base font-normal text-sky-ink">
                    ({g.pics.length} {g.pics.length === 1 ? "picture" : "pictures"})
                  </span>
                </h3>

                {g.pics.length > 0 ? (
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {g.pics.map((p, i) => (
                      <PicTile
                        key={p.key}
                        pic={p}
                        groupKey={g.key}
                        label={`picture ${i + 1} of group ${index + 1}`}
                        index={i}
                        canMove={g.pics.length > 1}
                        isCover={p.key === coverPic?.key}
                        showCover={totalPictures > 1}
                        dragging={dragKey === p.key}
                        busy={busy}
                        onDragKey={setDragKey}
                        onMove={(to) => movePic(g.key, p.key, to)}
                        onCover={() => setAsCover(p.key)}
                        onPoster={(poster) => setPoster(g.key, p.key, poster)}
                        onRemove={() => removePic(g.key, p.key)}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3">This group has no pictures yet.</p>
                )}

                <button
                  type="button"
                  className="btn btn-outline mt-4 w-full"
                  disabled={busy || full}
                  onClick={() => pickPictures(g.key)}
                >
                  Add more pictures to this group
                </button>

                <label
                  htmlFor={`caption-${g.key}`}
                  className="mt-5 block text-lg font-bold"
                >
                  Words under these pictures
                </label>
                <textarea
                  id={`caption-${g.key}`}
                  value={g.caption}
                  rows={3}
                  maxLength={5000}
                  onChange={(e) => setCaption(g.key, e.target.value)}
                  className={inputClass}
                />

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy || index === 0}
                    onClick={() => moveGroup(index, -1)}
                  >
                    Move group up
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy || index === groups.length - 1}
                    onClick={() => moveGroup(index, 1)}
                  >
                    Move group down
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={() => removeGroup(g.key, index + 1)}
                  >
                    Remove group
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <input
          ref={fileInput}
          type="file"
          accept={ACCEPTED_PICTURES}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          disabled={busy || full}
          onChange={(e) => addFiles(e.target.files)}
        />
        <button
          type="button"
          className="btn mt-5 w-full"
          disabled={busy || full}
          onClick={() => pickPictures(NEW_GROUP)}
        >
          {groups.length ? "Add more pictures (new group)" : "Add pictures"}
        </button>
        {preparing && (
          <p role="status" className="mt-3 text-lg font-bold">
            {preparing}
          </p>
        )}
        {full && (
          <p className="mt-3">
            This post has the most pictures allowed ({MAX_PICTURES}).
          </p>
        )}

        {coverPic && (
          <div className="mt-8 rounded-3xl border-2 border-sky/40 p-4 sm:p-5">
            <h3 className="text-xl">Cover picture</h3>
            <p className="mt-1">
              The cover is shown on the Updates and Home page cards and when
              the post is shared.
              {totalPictures > 1 && " To choose another one, press “Set as cover” under a picture."}
            </p>
            <p className="mt-4 font-bold">How the card will look:</p>
            <div className="mt-2 max-w-sm">
              <CoverPreview
                src={coverPic.preview}
                alt={`Cover: ${title.trim() || "this post"}`}
                poster={coverPic.poster}
                adjust={coverAdjust}
                title={title}
                eventDate={eventDate}
                postedAt={post?.created_at}
              />
            </div>
            {coverPic.poster ? (
              <p className="mt-4">
                This cover is a poster, so it is always shown whole and never
                cut.
              </p>
            ) : (
              <button
                type="button"
                className="btn mt-4 w-full sm:w-auto"
                disabled={busy}
                onClick={() => setAdjusting(true)}
              >
                Adjust cover
              </button>
            )}
          </div>
        )}
        {adjusting && coverPic && !coverPic.poster && (
          <CoverAdjuster
            src={coverPic.preview}
            width={coverPic.width}
            height={coverPic.height}
            initial={coverAdjust}
            title={title}
            eventDate={eventDate}
            postedAt={post?.created_at}
            onSave={(a) => {
              setCoverKey(coverPic.key);
              setAdjust(a);
              setAdjusting(false);
            }}
            onClose={() => setAdjusting(false)}
          />
        )}
      </div>

      <div>
        <p className="text-lg font-bold">YouTube videos</p>
        <p className="mt-1">
          Open the video on YouTube, press “Share”, then “Copy link”, and paste
          it here. You can leave this empty. A post can have pictures, videos,
          or both.
        </p>

        <ol className="mt-5 space-y-6">
          {videos.map((v, index) => (
            <VideoInput
              key={v.key}
              video={v}
              number={index + 1}
              many={videos.length > 1}
              busy={busy}
              onChange={(change) => setVideo(v.key, change)}
              onRemove={() => removeVideo(v.key)}
            />
          ))}
        </ol>

        <button
          type="button"
          className="btn btn-outline mt-5 w-full"
          disabled={busy || videos.length >= MAX_VIDEOS}
          onClick={() => setVideos((prev) => [...prev, emptyVideo()])}
        >
          Add another video
        </button>
        {videos.length >= MAX_VIDEOS && (
          <p className="mt-3">This post has the most videos allowed ({MAX_VIDEOS}).</p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-2xl border-2 border-sky-ink p-4 text-lg font-bold">
          {error}
        </p>
      )}
      {progress && (
        <p role="status" className="text-lg font-bold">
          {progress} Please keep this page open.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" className="btn flex-1" disabled={busy}>
          {editing ? "Save changes" : "Publish"}
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn btn-outline flex-1"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>

      {post && (
        <div className="border-t-2 border-sky/40 pt-8">
          <button
            type="button"
            className="btn btn-danger w-full sm:w-auto"
            disabled={busy}
            onClick={() => setConfirmingDelete(true)}
          >
            <TrashIcon size={22} />
            Delete post
          </button>
        </div>
      )}
      {post && confirmingDelete && (
        <ConfirmDelete
          titles={[post.title]}
          busy={deleting}
          onConfirm={deleteThisPost}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </form>
  );
}

function VideoInput({
  video,
  number,
  many,
  busy,
  onChange,
  onRemove,
}: {
  video: VideoField;
  number: number;
  many: boolean;
  busy: boolean;
  onChange: (change: Partial<Omit<VideoField, "key">>) => void;
  onRemove: () => void;
}) {
  const id = youTubeId(video.link);
  const invalid = Boolean(video.link.trim()) && !id;
  // YouTube sends back a tiny grey picture (120 wide) when a video doesn't exist.
  const [missingFor, setMissingFor] = useState<string | null>(null);
  const linkId = `video-link-${video.key}`;
  const hintId = `video-hint-${video.key}`;
  const name = many ? `video ${number}` : "video";

  return (
    <li className="rounded-3xl border-2 border-sky/40 p-4 sm:p-5">
      <label htmlFor={linkId} className="block text-lg font-bold">
        {many ? `Video ${number}: YouTube video link` : "YouTube video link"}
      </label>
      <input
        id={linkId}
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="https://youtu.be/…"
        value={video.link}
        onChange={(e) => onChange({ link: e.target.value })}
        aria-invalid={invalid || undefined}
        aria-describedby={hintId}
        className={inputClass}
      />
      <div id={hintId} aria-live="polite">
        {invalid && <p className="mt-2 font-bold">{BAD_LINK}</p>}
        {id && missingFor === id && (
          <p className="mt-2 font-bold">
            We could not find this video on YouTube. Please check that the link
            is right and the video is public or unlisted.
          </p>
        )}
      </div>

      {id && (
        <div className="mt-4 sm:max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- small staff-only preview */}
          <img
            key={id}
            src={videoThumbnail(id)}
            alt={`Preview of ${name}`}
            width={480}
            height={360}
            className="aspect-video w-full rounded-2xl bg-sky/10 object-cover"
            onLoad={(e) => setMissingFor(e.currentTarget.naturalWidth <= 120 ? id : null)}
            onError={() => setMissingFor(id)}
          />
          <p className="mt-2 text-[0.95rem]">Check this is the right video.</p>
        </div>
      )}

      <label htmlFor={`video-caption-${video.key}`} className="mt-5 block text-lg font-bold">
        Words under this video
      </label>
      <textarea
        id={`video-caption-${video.key}`}
        value={video.caption}
        rows={2}
        maxLength={2000}
        onChange={(e) => onChange({ caption: e.target.value })}
        className={inputClass}
      />

      {(many || video.link || video.caption) && (
        <button
          type="button"
          className="btn btn-outline mt-4 w-full sm:w-auto"
          disabled={busy}
          onClick={onRemove}
        >
          Remove {name}
        </button>
      )}
    </li>
  );
}

/** Smaller buttons that fit a picture tile on a phone (inline, because .btn sets its own size). */
const TILE_BUTTON = { minHeight: "2.75rem", padding: "0.5rem 0.75rem", fontSize: "1.0625rem" };

function GripIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {[6, 12, 18].flatMap((y) =>
        [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />),
      )}
    </svg>
  );
}

/** One picture in the editor, with its cover, poster, move and remove controls. */
function PicTile({
  pic,
  groupKey,
  label,
  index,
  canMove,
  isCover,
  showCover,
  dragging,
  busy,
  onDragKey,
  onMove,
  onCover,
  onPoster,
  onRemove,
}: {
  pic: Pic;
  groupKey: string;
  label: string;
  index: number;
  canMove: boolean;
  isCover: boolean;
  showCover: boolean;
  dragging: boolean;
  busy: boolean;
  onDragKey: (key: string) => void;
  onMove: (to: number) => void;
  onCover: () => void;
  onPoster: (poster: boolean) => void;
  onRemove: () => void;
}) {
  const posterId = `poster-${pic.key}`;
  return (
    <li
      data-pic={pic.key}
      data-group={groupKey}
      data-index={index}
      className={`rounded-2xl ${dragging ? "opacity-60 ring-4 ring-sky" : ""}`}
    >
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
        <img
          src={pic.preview}
          alt={label.replace(/^p/, "P")}
          draggable={false}
          className={`aspect-square w-full rounded-2xl bg-sky/10 ${
            pic.poster ? "object-contain" : "object-cover object-[50%_30%]"
          } ${isCover && showCover ? "ring-4 ring-sky" : ""}`}
        />
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
          {isCover && showCover && (
            <span className="rounded-full bg-sky px-3 py-1 text-[0.95rem] font-bold text-white shadow ring-2 ring-white">
              Cover
            </span>
          )}
          {pic.poster && (
            <span className="rounded-full bg-white px-3 py-1 text-[0.95rem] font-bold text-sky-ink shadow ring-2 ring-sky">
              Poster
            </span>
          )}
        </div>
        {canMove && (
          <button
            type="button"
            disabled={busy}
            aria-label={`Move ${label}. Drag it, or use the arrow keys.`}
            className="absolute top-2 right-2 flex h-11 w-11 cursor-grab touch-none items-center justify-center rounded-full bg-white text-sky-ink shadow ring-2 ring-sky active:cursor-grabbing"
            onPointerDown={(e) => {
              // The editor follows the pointer from here until it is let go.
              e.preventDefault();
              onDragKey(pic.key);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") onMove(index - 1);
              else if (e.key === "ArrowRight" || e.key === "ArrowDown") onMove(index + 1);
              else return;
              e.preventDefault();
            }}
          >
            <GripIcon />
          </button>
        )}
      </div>

      {showCover && !isCover && (
        <button
          type="button"
          className="btn mt-2 w-full"
          style={TILE_BUTTON}
          disabled={busy}
          onClick={onCover}
          aria-label={`Set ${label} as cover`}
        >
          Set as cover
        </button>
      )}
      <label
        htmlFor={posterId}
        className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border-2 border-sky/40 px-3 py-2 font-bold"
      >
        <input
          id={posterId}
          type="checkbox"
          checked={pic.poster}
          disabled={busy}
          onChange={(e) => onPoster(e.target.checked)}
          className="h-5 w-5 shrink-0 accent-[var(--color-sky-ink)]"
          aria-label={`Poster (flyer): ${label}`}
        />
        Poster
      </label>
      <button
        type="button"
        className="btn btn-outline mt-2 w-full"
        style={TILE_BUTTON}
        disabled={busy}
        onClick={onRemove}
        aria-label={`Remove ${label}`}
      >
        Remove
      </button>
    </li>
  );
}
