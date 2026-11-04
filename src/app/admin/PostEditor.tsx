"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { formalDate } from "@/lib/dates";
import { resizeImage } from "@/lib/resize-image";
import { browserClient } from "@/lib/supabase-browser";
import { imageUrl } from "@/lib/supabase-env";
import { BUCKET, type Post } from "@/lib/types";
import { refreshSite } from "./refresh";
import { inputClass } from "./ui";

type Item =
  | {
      kind: "existing";
      key: string;
      id: string;
      path: string;
      caption: string;
      width: number;
      height: number;
      preview: string;
    }
  | {
      kind: "new";
      key: string;
      blob: Blob;
      extension: string;
      caption: string;
      width: number;
      height: number;
      preview: string;
    };

const MAX_PICTURES = 20;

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
  const [items, setItems] = useState<Item[]>(
    () =>
      post?.images.map((i) => ({
        kind: "existing" as const,
        key: i.id,
        id: i.id,
        path: i.path,
        caption: i.caption,
        width: i.width,
        height: i.height,
        preview: imageUrl(i.path),
      })) ?? [],
  );
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const fileId = useId();
  const busy = preparing || Boolean(progress);

  // Free the memory used by picture previews when leaving the page.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(
    () => () =>
      itemsRef.current.forEach(
        (i) => i.kind === "new" && URL.revokeObjectURL(i.preview),
      ),
    [],
  );

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const room = MAX_PICTURES - items.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) {
      setError(`You can add up to ${MAX_PICTURES} pictures to one post.`);
    }
    setPreparing(true);
    const added: Item[] = [];
    let failed = 0;
    for (const file of chosen) {
      try {
        const r = await resizeImage(file);
        added.push({
          kind: "new",
          key: crypto.randomUUID(),
          blob: r.blob,
          extension: r.extension,
          width: r.width,
          height: r.height,
          caption: "",
          preview: URL.createObjectURL(r.blob),
        });
      } catch {
        failed++;
      }
    }
    setItems((prev) => [...prev, ...added]);
    setPreparing(false);
    if (failed) {
      setError(
        `${failed === 1 ? "One picture" : `${failed} pictures`} could not be used. Please choose JPEG or PNG photos.`,
      );
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function setCaption(key: string, caption: string) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, caption } : i)));
  }

  function move(index: number, by: -1 | 1) {
    setItems((prev) => {
      const next = [...prev];
      const [it] = next.splice(index, 1);
      next.splice(index + by, 0, it);
      return next;
    });
  }

  function removeItem(key: string) {
    setItems((prev) => {
      const it = prev.find((i) => i.key === key);
      if (it?.kind === "new") URL.revokeObjectURL(it.preview);
      return prev.filter((i) => i.key !== key);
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
    if (items.length === 0) {
      setError("Please add at least one picture.");
      return;
    }

    const fields = {
      title: cleanTitle,
      about: about.trim(),
      event_date: formalDate(eventDate) ? eventDate : null,
    };

    const supabase = browserClient();
    const uploaded: string[] = [];
    let createdId: string | null = null;

    try {
      // 1. Create the post (hidden until everything is uploaded) or update its title.
      let postId: string;
      if (post) {
        postId = post.id;
        setProgress("Saving…");
        const { error } = await supabase
          .from("posts")
          .update(fields)
          .eq("id", postId);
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

      // 2. Upload new pictures.
      const newItems = items.filter((i) => i.kind === "new");
      const newPaths = new Map<string, string>();
      for (let n = 0; n < newItems.length; n++) {
        const it = newItems[n];
        if (it.kind !== "new") continue;
        setProgress(`Uploading picture ${n + 1} of ${newItems.length}…`);
        const path = `${postId}/${crypto.randomUUID()}.${it.extension}`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, it.blob, {
          contentType: it.blob.type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw error;
        uploaded.push(path);
        newPaths.set(it.key, path);
      }

      setProgress("Saving…");

      // 3. Remove pictures that were taken out while editing.
      if (post) {
        const keptIds = new Set(
          items.filter((i) => i.kind === "existing").map((i) => i.key),
        );
        const removed = post.images.filter((i) => !keptIds.has(i.id));
        if (removed.length) {
          const { error } = await supabase
            .from("post_images")
            .delete()
            .in(
              "id",
              removed.map((r) => r.id),
            );
          if (error) throw error;
          await supabase.storage.from(BUCKET).remove(removed.map((r) => r.path));
        }
        // Update words and order of the pictures that stay.
        for (const [position, it] of items.entries()) {
          if (it.kind !== "existing") continue;
          const { error } = await supabase
            .from("post_images")
            .update({ caption: it.caption.trim(), position })
            .eq("id", it.id);
          if (error) throw error;
        }
      }

      // 4. Save the new pictures with their words.
      const rows = items.flatMap((it, position) =>
        it.kind === "new"
          ? [
              {
                post_id: postId,
                path: newPaths.get(it.key)!,
                caption: it.caption.trim(),
                width: it.width,
                height: it.height,
                position,
              },
            ]
          : [],
      );
      if (rows.length) {
        const { error } = await supabase.from("post_images").insert(rows);
        if (error) throw error;
      }

      // 5. Put a new post on the website.
      if (!post) {
        const { error } = await supabase
          .from("posts")
          .update({ published: true })
          .eq("id", postId);
        if (error) throw error;
      }

      await refreshSite();
      items.forEach((i) => i.kind === "new" && URL.revokeObjectURL(i.preview));
      setProgress("");
      onDone(
        post
          ? `Your changes to "${cleanTitle}" are saved.`
          : `"${cleanTitle}" is now on the website.`,
      );
    } catch (err) {
      console.error(err);
      // Tidy up a half-made new post so nothing broken is left behind.
      if (createdId) {
        if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded);
        await supabase.from("posts").delete().eq("id", createdId);
      }
      setProgress("");
      setError(
        "Something went wrong and the post was not saved. Please check your internet connection and press the button again.",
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
          Add one or more pictures. Write a few words under each one: they are
          shown on the website and read out by screen readers.
        </p>

        {items.length > 0 && (
          <ol className="mt-5 space-y-6">
            {items.map((it, index) => (
              <li key={it.key} className="rounded-3xl border-2 border-sky/40 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                <img
                  src={it.preview}
                  alt=""
                  width={it.width}
                  height={it.height}
                  className="h-auto max-h-80 w-full rounded-2xl object-contain"
                />
                <label
                  htmlFor={`caption-${it.key}`}
                  className="mt-4 block text-lg font-bold"
                >
                  Words under picture {index + 1}
                </label>
                <textarea
                  id={`caption-${it.key}`}
                  value={it.caption}
                  rows={3}
                  maxLength={2000}
                  onChange={(e) => setCaption(it.key, e.target.value)}
                  className={inputClass}
                />
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy || index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={() => removeItem(it.key)}
                  >
                    Remove picture
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <input
          ref={fileInput}
          id={fileId}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={busy || items.length >= MAX_PICTURES}
          onChange={(e) => addFiles(e.target.files)}
        />
        <button
          type="button"
          className="btn btn-outline mt-5 w-full"
          disabled={busy || items.length >= MAX_PICTURES}
          onClick={() => fileInput.current?.click()}
        >
          {preparing
            ? "Preparing pictures…"
            : items.length
              ? "Add more pictures"
              : "Add pictures"}
        </button>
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
