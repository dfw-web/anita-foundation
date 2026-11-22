"use client";

import { useEffect, useRef } from "react";
import { TrashIcon } from "@/components/Icons";

/**
 * "Are you sure?" box shown before deleting. Cancel is focused first, and
 * Esc or tapping Cancel closes it without deleting anything.
 */
export function ConfirmDelete({
  titles,
  busy,
  onConfirm,
  onCancel,
}: {
  /** Titles of the posts to delete. */
  titles: string[];
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  const one = titles.length === 1;
  const question = one ? `Delete “${titles[0]}”?` : `Delete ${titles.length} posts?`;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-text"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl border-2 border-sky/40 bg-white p-6 text-sky-ink backdrop:bg-sky-ink/40 sm:p-8"
    >
      <h2 id="confirm-delete-title" className="break-words text-2xl">
        {question}
      </h2>
      {!one && (
        <ul className="mt-3 list-disc space-y-1 pl-6 text-lg">
          {titles.map((t, i) => (
            <li key={i} className="break-words">{t}</li>
          ))}
        </ul>
      )}
      <p id="confirm-delete-text" className="mt-3 text-lg">
        This will remove {one ? "the post and its" : "the posts and their"} pictures
        from the website. This can&rsquo;t be undone.
      </p>
      {busy && (
        <p role="status" className="mt-3 text-lg font-bold">
          Deleting… Please keep this page open.
        </p>
      )}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button type="button" className="btn btn-outline" autoFocus disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>
          <TrashIcon size={22} />
          Yes, delete
        </button>
      </div>
    </dialog>
  );
}
