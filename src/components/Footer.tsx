import Link from "next/link";
import {
  LOCATION,
  NAV_LINKS,
  PHONE_DISPLAY,
  PHONE_HREF,
  SITE_NAME,
  TAGLINE,
} from "@/lib/site";
import { LocationIcon, PhoneIcon } from "./Icons";
import { WaveTop } from "./Decor";
import { Logo } from "./Logo";

const CREDIT_URL = "https://www.nexloftdigital.com.ng";
const creditLink = "underline-offset-2 hover:underline";

export function Footer() {
  return (
    <>
    <footer className="on-sky mt-auto">
      <WaveTop />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={56} alt="" />
            <p className="font-heading leading-tight">{SITE_NAME}</p>
          </div>
          <p className="mt-4">{TAGLINE}</p>
        </div>

        <nav aria-label="Footer">
          <ul className="space-y-2">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href}
                  prefetch={false} className="hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ul className="space-y-4">
          <li>
            <a href={PHONE_HREF} className="inline-flex items-center gap-3 hover:underline">
              <PhoneIcon />
              {PHONE_DISPLAY}
            </a>
          </li>
          <li className="flex items-start gap-3">
            <LocationIcon className="mt-1 shrink-0" />
            <span>{LOCATION}</span>
          </li>
        </ul>
      </div>
      <div className="border-t-2 border-white/60">
        <p className="mx-auto max-w-6xl px-4 py-5 sm:px-6">© {SITE_NAME}</p>
      </div>
    </footer>
    {/* Web designer's credit: a quiet white strip under the sky blue footer.
        Kept outside .on-sky so it stays small, in sky-ink (4.9:1 on white). */}
    <div className="bg-white px-4 py-2.5 text-center text-[0.75rem] leading-snug text-sky-ink">
      <p className="sm:hidden">
        <a href={CREDIT_URL} target="_blank" rel="noopener" className={creditLink}>
          Built by Nexloft Digital →
        </a>
      </p>
      <p className="hidden sm:block">
        Designed &amp; built by{" "}
        <a href={CREDIT_URL} target="_blank" rel="noopener" className={creditLink}>
          Nexloft Digital
        </a>
        {" · "}Want a website like this for your organisation?{" "}
        <a href={CREDIT_URL} target="_blank" rel="noopener" className={creditLink}>
          Let&rsquo;s talk →
        </a>
      </p>
    </div>
    </>
  );
}
