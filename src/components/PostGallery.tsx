"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { imageUrl } from "@/lib/supabase-env";
import type { PostGroup } from "@/lib/types";
import { ArrowRightIcon, CloseIcon } from "./Icons";

type Item = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

/**
 * The pictures of a post, group by group, each at its full shape (nothing
 * cropped). Tapping a picture opens it full-screen; swipe or use the arrows
 * to go through all the pictures, and close with X or Escape.
 */
export function PostGallery({
  groups,
  title,
  firstOnPage,
}: {
  groups: PostGroup[];
  title: string;
  /** True when the first group is the first thing on the page (load it straight away). */
  firstOnPage: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);

  // One list of all pictures, in page order, for the full-screen viewer.
  const items: Item[] = [];
  const startOf: number[] = [];
  for (const g of groups) {
    startOf.push(items.length);
    const words = g.caption || title;
    g.images.forEach((img, i) =>
      items.push({
        id: img.id,
        src: imageUrl(img.path),
        width: img.width,
        height: img.height,
        alt: g.images.length > 1 ? `${words} (picture ${i + 1} of ${g.images.length})` : words,
        caption: g.caption,
      }),
    );
  }

  return (
    <>
      {groups.map((group, g) => {
        const first = firstOnPage && g === 0;
        const count = group.images.length;
        return (
          <figure key={group.id} className={first ? undefined : "reveal"}>
            {count === 1 ? (
              <Thumb
                item={items[startOf[g]]}
                sizes="(min-width: 768px) 720px, 100vw"
                eager={first}
                className="rounded-3xl"
                onOpen={() => setOpen(startOf[g])}
              />
            ) : (
              <ul
                className={`columns-2 gap-2 sm:gap-3 ${
                  count === 2 || count === 4 ? "" : "md:columns-3"
                }`}
              >
                {group.images.map((img, i) => (
                  <li key={img.id} className="mb-2 break-inside-avoid sm:mb-3">
                    <Thumb
                      item={items[startOf[g] + i]}
                      sizes="(min-width: 768px) 360px, 50vw"
                      eager={first && i < 2}
                      className="rounded-2xl"
                      onOpen={() => setOpen(startOf[g] + i)}
                    />
                  </li>
                ))}
              </ul>
            )}
            {group.caption && (
              <figcaption className="mt-4 whitespace-pre-line text-lg">{group.caption}</figcaption>
            )}
          </figure>
        );
      })}
      {open !== null && (
        <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function Thumb({
  item,
  sizes,
  eager,
  className,
  onOpen,
}: {
  item: Item;
  sizes: string;
  eager: boolean;
  className: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`photo-frame block w-full cursor-zoom-in ${className}`}
    >
      <Image
        src={item.src}
        alt={item.alt}
        width={item.width}
        height={item.height}
        sizes={sizes}
        className="photo h-auto w-full"
        preload={eager}
        loading={eager ? undefined : "lazy"}
      />
      <span className="sr-only"> (opens the picture full-screen)</span>
    </button>
  );
}

/** Round icon buttons (inline, because the site's .btn sets its own padding). */
const NAV_BUTTON = { width: "3.25rem", height: "3.25rem", padding: 0 };

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: Item[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const item = items[index];
  const many = items.length > 1;
  const go = (by: number) => onIndex((index + by + items.length) % items.length);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    // Stop the page behind from scrolling while the viewer is open.
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, []);

  function onPointerDown(e: PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e: PointerEvent) {
    const s = start.current;
    start.current = null;
    if (!s || !many) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Picture viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
      }}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col bg-white p-0 text-sky-ink backdrop:bg-white"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <p className="text-lg font-bold" aria-live="polite">
          {many ? `Picture ${index + 1} of ${items.length}` : ""}
        </p>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="btn"
          style={NAV_BUTTON}
          aria-label="Close"
        >
          <CloseIcon />
        </button>
      </div>

      <div
        className="relative min-h-0 flex-1 touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        <Image
          key={item.id}
          src={item.src}
          alt={item.alt}
          fill
          sizes="100vw"
          className="object-contain"
          draggable={false}
        />
        {many && (
          <>
            {/* .btn sets its own position, so the boxes around the buttons place them. */}
            <div className="absolute inset-y-0 left-2 flex items-center sm:left-4">
              <button
                type="button"
                onClick={() => go(-1)}
                className="btn shadow-md"
                style={NAV_BUTTON}
                aria-label="Previous picture"
              >
                <ArrowRightIcon className="rotate-180" />
              </button>
            </div>
            <div className="absolute inset-y-0 right-2 flex items-center sm:right-4">
              <button
                type="button"
                onClick={() => go(1)}
                className="btn shadow-md"
                style={NAV_BUTTON}
                aria-label="Next picture"
              >
                <ArrowRightIcon />
              </button>
            </div>
          </>
        )}
      </div>

      {item.caption && (
        <p className="max-h-[25dvh] overflow-y-auto px-4 py-3 text-center text-lg whitespace-pre-line sm:px-6">
          {item.caption}
        </p>
      )}
    </dialog>
  );
}
