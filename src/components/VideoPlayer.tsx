"use client";

import { useState } from "react";
import { videoEmbedUrl, videoThumbnail } from "@/lib/youtube";
import { PlayIcon } from "./Icons";

/**
 * A YouTube video that costs almost nothing until someone wants it:
 * first only the thumbnail and a play button are shown, and the real
 * (privacy-friendly youtube-nocookie) player loads after a tap.
 */
export function VideoPlayer({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="photo-frame relative aspect-video overflow-hidden rounded-3xl">
      {playing ? (
        <iframe
          src={videoEmbedUrl(id)}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
          ref={(el) => el?.focus()}
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group/play absolute inset-0 h-full w-full cursor-pointer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own thumbnail */}
          <img
            src={videoThumbnail(id)}
            alt=""
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            className="photo absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-18 w-18 items-center justify-center rounded-full bg-sky text-white shadow-lg ring-4 ring-white transition-transform duration-200 group-hover/play:scale-110 group-focus-visible/play:scale-110 sm:h-20 sm:w-20">
              <PlayIcon size={34} className="translate-x-0.5" />
            </span>
          </span>
          <span className="sr-only">Play video: {title}</span>
        </button>
      )}
    </div>
  );
}
