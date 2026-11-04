import type { Metadata } from "next";
import { ContactLinks } from "@/components/ContactLinks";
import { ChevronDownIcon } from "@/components/Icons";
import { PageHero, Section } from "@/components/Section";
import { NEEDS, NEEDS_NOTE, PARTNER_INTRO } from "@/lib/content";
import { PHONE_DISPLAY } from "@/lib/site";

export const metadata: Metadata = {
  title: "Partner With Us",
  description:
    "Investors and partners are needed to raise US$1,000,000 for the construction of a facility in Makurdi, Benue State. See the medicines and medical equipment needed.",
  alternates: { canonical: "/partner" },
};

export default function PartnerPage() {
  return (
    <>
      <PageHero
        title="Partner With Us"
        intro={
          <div className="prose-site">
            {PARTNER_INTRO.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        }
      />

      <Section title="Medicines and medical equipment needed" id="needs">
        <div className="space-y-3">
          {NEEDS.map((n) => (
            <details
              key={n.group}
              className="rounded-2xl border-2 border-sky/40 bg-white open:border-sky"
            >
              <summary className="font-heading flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-4 text-lg font-bold text-sky-ink">
                <span>{n.group}</span>
                <span className="chevron inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky text-white transition-transform">
                  <ChevronDownIcon />
                </span>
              </summary>
              <ul className="list-disc space-y-1.5 px-5 pb-5 pl-10">
                {n.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <p className="mt-8 rounded-2xl border-2 border-sky-ink p-5 font-semibold">
          {NEEDS_NOTE}
        </p>
      </Section>

      <Section sky>
        <p className="font-heading max-w-3xl text-xl sm:text-2xl">
          Thank you for your cooperation. To partner with us, call or WhatsApp{" "}
          <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>.
        </p>
        <div className="mt-8">
          <ContactLinks onSky />
        </div>
      </Section>
    </>
  );
}
