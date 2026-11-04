import { ORGANOGRAM } from "@/lib/content";

function Box({ children, strong = false }: { children: string; strong?: boolean }) {
  return (
    <div
      className={`font-heading flex min-h-16 items-center justify-center rounded-2xl border-2 border-sky px-3 py-2 text-center font-bold ${
        strong ? "bg-sky text-[1.1875rem] text-white" : "bg-white text-sky-ink"
      }`}
    >
      {children}
    </div>
  );
}

/**
 * Organisation chart drawn with boxes and lines (styles: .org-* in globals.css).
 * Board -> CEO -> three Directors; the HODs hang only from Director, Medical Services.
 * Mobile: one indented vertical tree. Wider screens: Directors side by side.
 */
export function Organogram() {
  const { board, ceo, directors, hods } = ORGANOGRAM;
  const medical = "Director, Medical Services";

  return (
    <div className="org mx-auto max-w-5xl">
      <div className="org-top">
        <Box strong>{board}</Box>
      </div>
      <div className="org-v" aria-hidden="true" />
      <div className="org-top">
        <Box strong>{ceo}</Box>
      </div>
      <div className="org-v" aria-hidden="true" />

      <ul className="org-children org-directors" aria-label={`Reporting to ${ceo}`}>
        {directors.map((d) => (
          <li key={d}>
            <Box>{d}</Box>
            {d === medical && (
              <ul className="org-children org-hods" aria-label={`Reporting to ${medical}`}>
                {hods.map((h) => (
                  <li key={h}>
                    <Box>{h}</Box>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
