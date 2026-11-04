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

export function Footer() {
  return (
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
        <p className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pb-5 sm:pr-28">© {SITE_NAME}</p>
      </div>
    </footer>
  );
}
