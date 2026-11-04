import type { ReactNode } from "react";

export const inputClass =
  "mt-2 block w-full rounded-2xl border-2 border-sky-ink bg-white px-4 py-3 text-lg text-sky-ink";

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-sky/40 p-6 sm:p-8">
      <h1 className="text-[1.75rem] sm:text-4xl">{title}</h1>
      <div className="mt-5">{children}</div>
    </div>
  );
}
