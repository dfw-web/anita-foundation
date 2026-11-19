import type { Metadata } from "next";
import Image from "next/image";
import type { CSSProperties } from "react";
import { Organogram } from "@/components/Organogram";
import { ScriptureQuote } from "@/components/ScriptureQuote";
import { PageHero, Section } from "@/components/Section";
import { CORE_VALUES, MISSION, PILLARS_INTRO, VISION, WHO_WE_ARE } from "@/lib/content";
import aboutPhoto from "../../../public/images/about-us.webp";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Anita Puzenyui Foundation is a non-profit legal entity founded in 2014 by Rev. Dr. (Mrs.) Anita Israel Ango, with its head office in Makurdi, Benue State.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHero title="About Us" />

      <Section title="Who we are" id="who-we-are">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <p className="text-lg">{WHO_WE_ARE}</p>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl">
            <Image
              src={aboutPhoto}
              alt="Anita Puzenyui Foundation team visiting children in Makurdi"
              fill
              sizes="(min-width: 1152px) 552px, (min-width: 1024px) 48vw, 100vw"
              className="object-cover object-[50%_30%]"
              placeholder="blur"
            />
          </div>
        </div>
      </Section>

      <Section sky>
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="heading-bar text-[1.75rem] sm:text-3xl">Vision</h2>
            <p className="mt-4">{VISION}</p>
          </div>
          <div>
            <h2 className="heading-bar text-[1.75rem] sm:text-3xl">Mission</h2>
            <p className="mt-4">{MISSION}</p>
          </div>
        </div>
      </Section>

      <Section title="Core values" id="core-values" revealContent={false}>
        <ul className="reveal-group grid gap-5 md:grid-cols-3">
          {CORE_VALUES.map((v, i) => (
            <li key={v.name} className="reveal-step" style={{ "--i": i } as CSSProperties}>
              <div className="card h-full rounded-3xl border-2 border-sky/30 bg-white p-6 sm:p-7">
                <h3 className="text-xl">{v.name}</h3>
                <p className="mt-2">{v.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Our pillars" id="pillars" sky>
        <p className="mb-8">{PILLARS_INTRO}</p>
        <ScriptureQuote />
      </Section>

      <Section title="Organogram" id="organogram" revealContent={false}>
        <Organogram />
      </Section>
    </>
  );
}
