import { SCRIPTURE, SCRIPTURE_REF } from "@/lib/content";

export function ScriptureQuote() {
  return (
    <figure className="relative mx-auto max-w-3xl text-center">
      <span
        aria-hidden="true"
        className="quote-mark font-heading pointer-events-none absolute -top-14 left-0 select-none text-[9rem] leading-none sm:-left-10 sm:-top-16 sm:text-[12rem]"
      >
        &ldquo;
      </span>
      <blockquote className="relative font-heading text-xl leading-relaxed sm:text-2xl">
        <p>&ldquo;{SCRIPTURE}&rdquo;</p>
      </blockquote>
      <figcaption className="relative mt-6">
        <cite className="not-italic">{SCRIPTURE_REF}</cite>
      </figcaption>
    </figure>
  );
}
