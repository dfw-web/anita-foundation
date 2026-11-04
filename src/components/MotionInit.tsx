"use client";

import { useEffect } from "react";

/**
 * Small, dependency-free motion helper (renders nothing).
 * - Marks <html> as .is-scrolled once the page is scrolled (header shrinks).
 * - Adds .js-motion to <html>; only then do reveal / photo-fade styles hide
 *   anything, so the site is fully visible if JavaScript never runs.
 * - Reveals .reveal / .reveal-group elements the first time they scroll into
 *   view (IntersectionObserver + CSS transitions).
 * - Fades update photos (.photo) in once loaded.
 * With prefers-reduced-motion, nothing is hidden or animated.
 */
export function MotionInit() {
  useEffect(() => {
    const root = document.documentElement;
    const cleanups: (() => void)[] = [];

    const sentinel = document.getElementById("top-sentinel");
    if (sentinel) {
      const headerObserver = new IntersectionObserver(([entry]) =>
        root.classList.toggle("is-scrolled", !entry.isIntersecting),
      );
      headerObserver.observe(sentinel);
      cleanups.push(() => headerObserver.disconnect());
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => cleanups.forEach((c) => c());
    }

    const markLoaded = (img: HTMLImageElement) => {
      img.classList.add("loaded");
      img.closest(".photo-frame")?.classList.add("loaded");
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );

    const inView = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight && r.bottom > 0;
    };

    // `initial`: elements already on screen at first load just show (no flash).
    const scan = (scope: ParentNode, initial: boolean) => {
      scope.querySelectorAll<HTMLElement>(".reveal, .reveal-group").forEach((el) => {
        if (el.dataset.revealWatched) return;
        el.dataset.revealWatched = "1";
        if (initial && inView(el)) el.classList.add("is-visible");
        else revealObserver.observe(el);
      });
      scope.querySelectorAll<HTMLImageElement>("img.photo").forEach((img) => {
        if (img.complete) markLoaded(img);
      });
    };

    const onImageDone = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLImageElement && t.classList.contains("photo")) markLoaded(t);
    };
    document.addEventListener("load", onImageDone, true);
    document.addEventListener("error", onImageDone, true);

    scan(document, true);
    root.classList.add("js-motion");

    // Pages opened later without a full reload (client-side navigation).
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node.parentElement ?? node, false);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    cleanups.push(() => {
      revealObserver.disconnect();
      mutations.disconnect();
      document.removeEventListener("load", onImageDone, true);
      document.removeEventListener("error", onImageDone, true);
      root.classList.remove("js-motion");
    });
    return () => cleanups.forEach((c) => c());
  }, []);

  return null;
}
