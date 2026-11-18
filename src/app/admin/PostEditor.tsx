"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { formalDate } from "@/lib/dates";
import { ACCEPTED_PICTURES, resizeImage } from "@/lib/resize-image";
import { browserClient } from "@/lib/supabase-browser";
import { imageUrl } from "@/lib/supabase-env";
import { BUCKET, isMissingVideosColumn, type Post } from "@/lib/types";
import { videoThumbnail, youTubeId } from "@/lib/youtube";
import { refreshSite } from "./refresh";
import { inputClass } from "./ui";

type Pic =
  | {
      kind: "existing";
      key: string;
      id: string;
      path: string;
      width: number;
      height: number;
      preview: string;
    }
  | {
      kind: "new";
      key: string;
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
  const [preparing, setPreparing] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const addTarget = useRef<string>(NEW_GROUP);
  const busy = Boolean(preparing || progress);
  const totalPictures = groups.reduce((n, g) => n + g.pics.length, 0);
  const full = totalPictures >= MAX_PICTURES;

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
        });
      } catch (e) {
        console.error("Could not prepare picture", chosen[n].name, e);
        failed++;
      }
    }
    if (fileInput.current) fileInput.current.value = "";
    setPreparing("");

    if (added.length) {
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
              .update({ position, group_id: groupId })
              .eq("id", p.id);
            if (error) throw error;
          } else {
            newRows.push({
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

      // 5. Put a new post on the website.
      if (!post) {
        const { error } = await supabase
          .from("posts")
          .update({ published: true })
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
      const needsMigration = isMissingVideosColumn(err as { code?: string; message?: string });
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
          ? "Videos can't be saved yet because the database needs an update (supabase/migrations/004_post_videos.sql). Please ask the website manager. The post was not saved."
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
                      <li key={p.key}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                        <img
                          src={p.preview}
                          alt={`Picture ${i + 1} of group ${index + 1}`}
                          className="aspect-square w-full rounded-2xl bg-sky/10 object-cover"
                        />
                        <button
                          type="button"
                          className="btn btn-outline mt-2 min-h-11 w-full px-3 py-2 text-base"
                          disabled={busy}
                          onClick={() => removePic(g.key, p.key)}
                          aria-label={`Remove picture ${i + 1} from group ${index + 1}`}
                        >
                          Remove
                        </button>
                      </li>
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
