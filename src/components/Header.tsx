import Link from "next/link";
import { NAV_LINKS, SITE_NAME } from "@/lib/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

export function Header() {
  return (
    <header className="site-header on-sky sticky top-0 z-40">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sky-ink"
      >
        Skip to main content
      </a>
      <div className="header-inner mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 no-underline"
          aria-label={`${SITE_NAME}, home`}
        >
          <span className="header-logo inline-flex origin-left">
            <Logo size={48} eager />
          </span>
          <span className="font-heading hidden leading-tight min-[400px]:block lg:hidden xl:block">
            Anita Puzenyui
            <br />
            Foundation
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  prefetch={false}
                  className="nav-link block rounded-full px-3 py-2"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <MobileMenu />
      </div>
    </header>
  );
}
