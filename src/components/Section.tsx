import type { CSSProperties, ReactNode } from "react";
import { LogoWatermark, WaveBottom } from "./Decor";

export function Section({
  title,
  id,
  children,
  sky = false,
  className = "",
  revealContent = true,
}: {
  title?: string;
  id?: string;
  children: ReactNode;
  sky?: boolean;
  className?: string;
  /** Set false when the content reveals itself (e.g. staggered cards). */
  revealContent?: boolean;
}) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`${sky ? "on-sky" : ""} ${className}`}
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        {title && (
          <h2
            id={headingId}
            className="reveal heading-bar mb-8 text-[1.75rem] sm:text-4xl"
          >
            {title}
          </h2>
        )}
        <div className={revealContent ? "reveal" : undefined}>{children}</div>
      </div>
    </section>
  );
}

export function PageHero({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <div className="on-sky relative overflow-hidden">
      <LogoWatermark className="-right-16 top-1/2 h-[26rem] w-[26rem] -translate-y-1/2 sm:right-0 sm:h-[34rem] sm:w-[34rem]" />
      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
        <h1 className="hero-in text-[2rem] sm:text-5xl">{title}</h1>
        {intro && (
          <div className="hero-in mt-5 max-w-3xl" style={{ "--i": 1 } as CSSProperties}>
            {intro}
          </div>
        )}
      </div>
      <WaveBottom />
    </div>
  );
}
