import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ContactLinks } from "@/components/ContactLinks";
import { LogoWatermark, WaveBottom } from "@/components/Decor";
import { ArrowRightIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { PostCard } from "@/components/PostCard";
import { ProgrammeCards } from "@/components/ProgrammeCards";
import { ScriptureQuote } from "@/components/ScriptureQuote";
import { Section } from "@/components/Section";
import { VISION } from "@/lib/content";
import { getPublishedPosts } from "@/lib/posts";
import { SITE_NAME, TAGLINE } from "@/lib/site";
import heroPhoto from "../../public/images/home-hero.webp";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export default function HomePage() {
  return (
    <>
      {/* Split hero: white text on a solid sky-ink panel (4.9:1), photo beside it with no overlay. */}
      <div className="on-sky hero-ink relative overflow-hidden">
        <LogoWatermark className="-left-40 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 sm:h-[44rem] sm:w-[44rem]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-24 pt-14 sm:px-6 sm:pb-32 sm:pt-20 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="hero-in" style={step(0)}>
              <Logo size={160} alt={`${SITE_NAME} logo`} eager />
            </div>
            <h1 className="hero-in mt-8 text-[2.1rem] sm:text-5xl lg:text-[3.25rem]" style={step(0)}>
              {SITE_NAME}
            </h1>
            <p
              className="hero-in font-heading mt-4 text-xl font-semibold sm:text-2xl"
              style={step(1)}
            >
              {TAGLINE}
            </p>
            <div className="hero-in mt-8 w-full sm:w-auto" style={step(2)}>
              <Link href="/what-we-do" className="btn btn-white w-full sm:w-auto">
                What We Do
              </Link>
            </div>
          </div>
          <div
            className="hero-in relative aspect-[4/3] w-full overflow-hidden rounded-3xl"
            style={step(2)}
          >
            <Image
              src={heroPhoto}
              alt="Anita Puzenyui Foundation with children at Talitacumi Orphanage Foundation, Makurdi"
              fill
              preload
              sizes="(min-width: 1152px) 552px, (min-width: 1024px) 48vw, 100vw"
              className="object-cover object-[50%_30%]"
              placeholder="blur"
            />
          </div>
        </div>
        <WaveBottom />
      </div>

      <Section title="Our vision" id="vision">
        <p className="max-w-4xl text-xl leading-relaxed sm:text-2xl">{VISION}</p>
        <Link href="/about" className="btn mt-8">
          About Us <ArrowRightIcon />
        </Link>
      </Section>

      <Section
        title="Our major programmes"
        id="programmes"
        className="border-t-2 border-sky/20"
        revealContent={false}
      >
        <ProgrammeCards />
        <div className="reveal">
          <Link href="/what-we-do" className="btn mt-10">
            What We Do <ArrowRightIcon />
          </Link>
        </div>
      </Section>

      <LatestUpdates />

      <Section sky>
        <ScriptureQuote />
      </Section>

      <Section title="Contact us" id="contact">
        <ContactLinks />
      </Section>
    </>
  );
}

async function LatestUpdates() {
  const posts = await getPublishedPosts(3);
  if (posts.length === 0) return null;
  return (
    <Section
      title="Latest updates"
      id="updates"
      className="border-t-2 border-sky/20"
      revealContent={false}
    >
      <ul className="reveal-group grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p, i) => (
          <li key={p.id} className="reveal-step" style={step(i)}>
            <PostCard post={p} />
          </li>
        ))}
      </ul>
      <div className="reveal">
        <Link href="/updates" className="btn mt-10">
          All updates <ArrowRightIcon />
        </Link>
      </div>
    </Section>
  );
}
