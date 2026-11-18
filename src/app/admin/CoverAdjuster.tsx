"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CalendarIcon } from "@/components/Icons";
import { formalDate, formalDateFromTimestamp } from "@/lib/dates";
import {
  coverStyles,
  DEFAULT_ADJUST,
  MAX_ZOOM,
  MIN_ZOOM,
  type CoverAdjust,
} from "@/lib/types";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const ZOOM_STEP = 0.25;
/** Round icon button (inline, because the site's .btn sets its own padding). */
const ROUND = { width: "3.25rem", height: "3.25rem", padding: 0 };

/**
 * The cover in the card's shape, exactly as the site shows it (same shape,
 * same framing rules), with a plain <img> so it updates instantly while
 * staff adjust it.
 */
function CardFrame({
  src,
  alt,
  poster,
  adjust,
}: {
  src: string;
  alt: string;
  poster: boolean;
  adjust: CoverAdjust | null;
}) {
  const styles = coverStyles(adjust);
  return (
    <div className="photo-frame aspect-[4/3] rounded-t-[1.35rem]">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element -- live staff preview
        <img src={src} alt={alt} draggable={false} className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <div className="absolute inset-0" style={styles.wrapper}>
          {/* eslint-disable-next-line @next/next/no-img-element -- live staff preview */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="absolute inset-0 h-full w-full"
            style={styles.image}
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

/** A copy of the Updates card, to show staff how the post will look. */
export function CoverPreview({
  src,
  alt,
  poster,
  adjust,
  title,
  eventDate,
  postedAt,
}: {
  src: string;
  alt: string;
  poster: boolean;
  adjust: CoverAdjust | null;
  title: string;
  eventDate: string;
  /** When the post was first published (now, for a new post). */
  postedAt?: string;
}) {
  const date = formalDate(eventDate);
  return (
    <div className="flex flex-col rounded-3xl border-2 border-sky/30 bg-white" aria-hidden="true">
      <CardFrame src={src} alt={alt} poster={poster} adjust={adjust} />
      <div className="p-5">
        <p className="font-heading text-xl leading-tight font-bold text-sky">{title.trim() || "Your title"}</p>
        {date && (
          <p className="mt-2 flex items-center gap-2 font-bold">
            <CalendarIcon size={20} className="shrink-0 text-sky" />
            {date}
          </p>
        )}
        <p className="mt-2 text-[0.95rem]">Posted {formalDateFromTimestamp(postedAt ?? new Date().toISOString())}</p>
      </div>
    </div>
  );
}

/**
 * Full-screen editor for framing the cover in the card shape: drag to move,
 * slider / + / − / pinch / mouse wheel to zoom. Only the numbers are saved;
 * the photo itself is never changed.
 */
export function CoverAdjuster({
  src,
  width,
  height,
  initial,
  title,
  eventDate,
  postedAt,
  onSave,
  onClose,
}: {
  src: string;
  width: number;
  height: number;
  initial: CoverAdjust | null;
  title: string;
  eventDate: string;
  postedAt?: string;
  /** null means "not adjusted" (the default framing). */
  onSave: (adjust: CoverAdjust | null) => void;
  onClose: () => void;
}) {
  const [a, setA] = useState<CoverAdjust>(initial ?? DEFAULT_ADJUST);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, []);

  // Mouse wheel / trackpad zoom (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setA((p) => ({ ...p, zoom: clamp(p.zoom * Math.exp(-e.deltaY / 500), MIN_ZOOM, MAX_ZOOM) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const setZoom = (zoom: number) => setA((p) => ({ ...p, zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM) }));

  /** Moves the photo by (dx, dy) screen pixels, keeping the card fully covered. */
  function pan(dx: number, dy: number) {
    const el = frame.current;
    if (!el) return;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const fit = Math.max(W / width, H / height);
    setA((p) => {
      // How far the photo can move past the card edge, in pixels.
      const spareX = p.zoom * width * fit - W;
      const spareY = p.zoom * height * fit - H;
      return {
        ...p,
        x: spareX > 0.5 ? clamp(p.x - (dx / spareX) * 100, 0, 100) : p.x,
        y: spareY > 0.5 ? clamp(p.y - (dy / spareY) * 100, 0, 100) : p.y,
      };
    });
  }

  const distance = () => {
    const [p, q] = [...pointers.current.values()];
    return Math.hypot(p.x - q.x, p.y - q.y);
  };

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { dist: distance(), zoom: a.zoom };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      pan(e.clientX - last.x, e.clientY - last.y);
    } else if (pointers.current.size === 2 && pinch.current) {
      const start = pinch.current;
      setZoom((start.zoom * distance()) / Math.max(1, start.dist));
    }
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function save() {
    const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
    const result = { zoom: round(a.zoom, 2), x: round(a.x, 1), y: round(a.y, 1) };
    const isDefault =
      result.zoom === DEFAULT_ADJUST.zoom && result.x === DEFAULT_ADJUST.x && result.y === DEFAULT_ADJUST.y;
    onSave(isDefault ? null : result);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="adjust-title"
      onClose={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-white p-0 text-sky-ink backdrop:bg-white"
    >
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
        <h2 id="adjust-title" className="text-2xl sm:text-3xl">
          Adjust cover
        </h2>
        <p className="mt-2 text-lg">
          Drag the photo to move it. Use the slider or the − and + buttons to
          zoom (on a phone you can also pinch). The photo itself is not
          changed, so you can adjust it again at any time.
        </p>

        <div className="mt-6 grid gap-8 md:grid-cols-[3fr_2fr] md:items-start">
          <div>
            <div
              ref={frame}
              className="relative aspect-[4/3] cursor-grab touch-none overflow-hidden rounded-2xl bg-sky/10 ring-4 ring-sky select-none active:cursor-grabbing"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              role="img"
              aria-label="The cover in the card shape. Drag to move the photo."
            >
              <div className="absolute inset-0" style={coverStyles(a).wrapper}>
                {/* eslint-disable-next-line @next/next/no-img-element -- live staff editor */}
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  style={coverStyles(a).image}
                />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                className="btn btn-outline shrink-0"
                style={ROUND}
                onClick={() => setZoom(a.zoom - ZOOM_STEP)}
                disabled={a.zoom <= MIN_ZOOM}
                aria-label="Zoom out"
              >
                <Minus aria-hidden="true" />
              </button>
              <label htmlFor="cover-zoom" className="sr-only">
                Zoom
              </label>
              <input
                id="cover-zoom"
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.01}
                value={a.zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-valuetext={`${Math.round(a.zoom * 100)}%`}
                className="h-12 min-w-0 flex-1 cursor-pointer accent-[var(--color-sky)]"
              />
              <button
                type="button"
                className="btn btn-outline shrink-0"
                style={ROUND}
                onClick={() => setZoom(a.zoom + ZOOM_STEP)}
                disabled={a.zoom >= MAX_ZOOM}
                aria-label="Zoom in"
              >
                <Plus aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-center font-bold" aria-hidden="true">
              Zoom: {Math.round(a.zoom * 100)}%
            </p>
          </div>

          <div>
            <p className="text-lg font-bold">Preview of the card on the website</p>
            <div className="mt-3 max-w-sm">
              <CoverPreview
                src={src}
                alt=""
                poster={false}
                adjust={a}
                title={title}
                eventDate={eventDate}
                postedAt={postedAt}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button type="button" className="btn" onClick={save}>
            Save
          </button>
          <button type="button" className="btn btn-outline" onClick={() => setA(DEFAULT_ADJUST)}>
            Reset
          </button>
          <button type="button" className="btn btn-outline" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
        <p className="mt-3">
          “Save” keeps this framing for the post. Remember to press “Publish”
          or “Save changes” afterwards.
        </p>
      </div>
    </dialog>
  );
}
