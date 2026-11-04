import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { LocationIcon, PhoneIcon, WhatsAppIcon } from "@/components/Icons";
import { PageHero, Section } from "@/components/Section";
import { LOCATION, PHONE_DISPLAY, PHONE_HREF, WHATSAPP_HREF } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact Anita Puzenyui Foundation in ${LOCATION}. Phone or WhatsApp ${PHONE_DISPLAY}.`,
  alternates: { canonical: "/contact" },
};

const card = "card flex h-full flex-col rounded-3xl border-2 border-sky/40 bg-white p-6 sm:p-7";
const icon =
  "inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky text-white";
const link = "mt-2 self-start text-lg font-bold underline underline-offset-4";

export default function ContactPage() {
  return (
    <>
      <PageHero title="Contact" />
      <Section revealContent={false}>
        <ul className="reveal-group grid gap-5 md:grid-cols-3">
          <li className="reveal-step" style={{ "--i": 0 } as CSSProperties}>
            <div className={card}>
            <span className={icon}>
              <LocationIcon size={28} />
            </span>
            <h2 className="mt-5 text-xl">Location</h2>
            <p className="mt-2 text-lg">{LOCATION}</p>
            </div>
          </li>
          <li className="reveal-step" style={{ "--i": 1 } as CSSProperties}>
            <div className={card}>
            <span className={icon}>
              <PhoneIcon size={28} />
            </span>
            <h2 className="mt-5 text-xl">Phone</h2>
            <a href={PHONE_HREF} className={link}>
              {PHONE_DISPLAY}
            </a>
            </div>
          </li>
          <li className="reveal-step" style={{ "--i": 2 } as CSSProperties}>
            <div className={card}>
            <span className={icon}>
              <WhatsAppIcon size={28} />
            </span>
            <h2 className="mt-5 text-xl">WhatsApp</h2>
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              {PHONE_DISPLAY}
              <span className="sr-only"> (opens WhatsApp in a new tab)</span>
            </a>
            </div>
          </li>
        </ul>
      </Section>
    </>
  );
}
