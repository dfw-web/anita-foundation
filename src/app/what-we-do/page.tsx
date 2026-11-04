import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { CheckIcon } from "@/components/Icons";
import { ProgrammeCards } from "@/components/ProgrammeCards";
import { PageHero, Section } from "@/components/Section";
import { AIMS, HUMANITARIAN, SERVICES, WHAT_WE_DO_INTRO } from "@/lib/content";

export const metadata: Metadata = {
  title: "What We Do",
  description:
    "Healthcare and charity from Anita Puzenyui Foundation: medical outreach, reproductive health, child health, dental health, disease prevention and community health education.",
  alternates: { canonical: "/what-we-do" },
};

function TickList({ items, cols = "" }: { items: string[]; cols?: string }) {
  return (
    <ul className={`grid gap-x-8 gap-y-4 ${cols}`}>
      {items.map((i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky text-white">
            <CheckIcon size={16} strokeWidth={3} />
          </span>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}

export default function WhatWeDoPage() {
  return (
    <>
      <PageHero
        title="What We Do"
        intro={
          <div className="prose-site">
            {WHAT_WE_DO_INTRO.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        }
      />

      <Section title="Aims and objectives" id="aims">
        <TickList items={AIMS} cols="md:grid-cols-2" />
      </Section>

      <Section
        title="Major programmes"
        id="programmes"
        className="border-t-2 border-sky/20"
        revealContent={false}
      >
        <ProgrammeCards />
      </Section>

      <Section
        title="Additional humanitarian programmes"
        id="humanitarian"
        sky
        revealContent={false}
      >
        <ul className="reveal-group grid gap-4 sm:grid-cols-2">
          {HUMANITARIAN.map((h, i) => (
            <li
              key={h}
              className="reveal-step rounded-2xl border-2 border-white p-5"
              style={{ "--i": i } as CSSProperties}
            >
              {h}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Our services" id="services">
        <ul className="flex flex-wrap gap-3">
          {SERVICES.map((s) => (
            <li
              key={s}
              className="rounded-full border-2 border-sky-ink px-4 py-2 font-semibold"
            >
              {s}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
