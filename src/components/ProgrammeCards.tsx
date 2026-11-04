import { PROGRAMMES } from "@/lib/content";
import { ProgrammeGlyph } from "./Icons";

export function ProgrammeCards({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {PROGRAMMES.map((p) => (
        <li
          key={p.department}
          className="rounded-3xl border-2 border-sky/30 bg-white p-6 sm:p-7"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky text-white">
            <ProgrammeGlyph name={p.icon} size={28} />
          </span>
          <H className="mt-5 text-xl">{p.department}</H>
          <p className="mt-2">{p.activities}</p>
        </li>
      ))}
    </ul>
  );
}
