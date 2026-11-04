import type { ReactNode } from "react";

export function Section({
  title,
  id,
  children,
  sky = false,
  className = "",
}: {
  title?: string;
  id?: string;
  children: ReactNode;
  sky?: boolean;
  className?: string;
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
          <h2 id={headingId} className="mb-8 text-[1.75rem] sm:text-4xl">
            {title}
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

export function PageHero({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <div className="on-sky">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-[2rem] sm:text-5xl">{title}</h1>
        {intro && <div className="mt-5 max-w-3xl">{intro}</div>}
      </div>
    </div>
  );
}
