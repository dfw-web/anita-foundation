import { SCRIPTURE, SCRIPTURE_REF } from "@/lib/content";

export function ScriptureQuote() {
  return (
    <figure className="mx-auto max-w-3xl text-center">
      <blockquote className="font-heading text-xl leading-relaxed sm:text-2xl">
        <p>&ldquo;{SCRIPTURE}&rdquo;</p>
      </blockquote>
      <figcaption className="mt-6">
        <cite className="not-italic">{SCRIPTURE_REF}</cite>
      </figcaption>
    </figure>
  );
}
