import { ORGANOGRAM } from "@/lib/content";

function Box({ children, strong = false }: { children: string; strong?: boolean }) {
  return (
    <div
      className={`font-heading flex min-h-16 items-center justify-center rounded-2xl border-2 px-4 py-3 text-center font-bold ${
        strong
          ? "border-sky bg-sky text-[1.1875rem] text-white"
          : "border-sky bg-white text-sky-ink"
      }`}
    >
      {children}
    </div>
  );
}

function Line() {
  return <div aria-hidden="true" className="mx-auto h-8 w-[3px] rounded bg-sky" />;
}

/** Organisation chart drawn with boxes and lines; it reflows on small screens. */
export function Organogram() {
  const { board, ceo, directors, hods } = ORGANOGRAM;
  return (
    <div className="mx-auto max-w-5xl">
      {/* Text version for screen readers */}
      <ol className="sr-only">
        <li>{board}</li>
        <li>{ceo}</li>
        <li>
          Directors: {directors.join("; ")}
        </li>
        <li>
          Heads of department: {hods.join("; ")}
        </li>
      </ol>

      <div aria-hidden="true">
        <div className="mx-auto max-w-xs">
          <Box strong>{board}</Box>
        </div>
        <Line />
        <div className="mx-auto max-w-xs">
          <Box strong>{ceo}</Box>
        </div>
        <Line />
        <Group items={directors} cols="sm:grid-cols-3" />
        <Line />
        <Group items={hods} cols="sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    </div>
  );
}

function Group({ items, cols }: { items: string[]; cols: string }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-sky p-3 sm:p-4">
      <ul className={`grid grid-cols-1 gap-3 ${cols}`}>
        {items.map((i) => (
          <li key={i}>
            <Box>{i}</Box>
          </li>
        ))}
      </ul>
    </div>
  );
}
