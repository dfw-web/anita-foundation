import type { CSSProperties } from "react";
import { ORGANOGRAM } from "@/lib/content";

// Reveal order, top-down: Board -> CEO -> Directors -> HODs.
const step = (i: number) => ({ "--i": i }) as CSSProperties;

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
    <div
      className="org reveal-group mx-auto max-w-5xl"
      style={{ "--step": "160ms" } as CSSProperties}
    >
      <div className="org-top reveal-step" style={step(0)}>
        <Box strong>{board}</Box>
      </div>
      <div className="org-v reveal-step" style={step(1)} aria-hidden="true" />
      <div className="org-top reveal-step" style={step(2)}>
        <Box strong>{ceo}</Box>
      </div>
      <div className="org-v reveal-step" style={step(3)} aria-hidden="true" />

      <ul
        className="org-children org-directors reveal-step"
        style={step(4)}
        aria-label={`Reporting to ${ceo}`}
      >
        {directors.map((d) => (
          <li key={d}>
            <Box>{d}</Box>
            {d === medical && (
              <ul
                className="org-children org-hods reveal-step"
                style={step(5)}
                aria-label={`Reporting to ${medical}`}
              >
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
