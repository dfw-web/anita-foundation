import Link from "next/link";
import { ContactLinks } from "@/components/ContactLinks";
import { ArrowRightIcon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { PostCard } from "@/components/PostCard";
import { ProgrammeCards } from "@/components/ProgrammeCards";
import { ScriptureQuote } from "@/components/ScriptureQuote";
import { Section } from "@/components/Section";
import { VISION } from "@/lib/content";
import { getPublishedPosts } from "@/lib/posts";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <div className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
          <Logo size={160} alt={`${SITE_NAME} logo`} />
          <h1 className="mt-8 text-[2.1rem] sm:text-5xl lg:text-6xl">{SITE_NAME}</h1>
          <p className="font-heading mt-4 text-xl font-semibold sm:text-2xl">
            {TAGLINE}
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/what-we-do" className="btn">
              What We Do
            </Link>
            <Link href="/partner" className="btn btn-outline">
              Partner With Us
            </Link>
          </div>
        </div>
      </div>

      <Section title="Our vision" id="vision" sky>
        <p className="max-w-4xl text-xl leading-relaxed sm:text-2xl">{VISION}</p>
        <Link href="/about" className="btn btn-white mt-8">
          About Us <ArrowRightIcon />
        </Link>
      </Section>

      <Section title="Our major programmes" id="programmes">
        <ProgrammeCards />
        <Link href="/what-we-do" className="btn mt-10">
          What We Do <ArrowRightIcon />
        </Link>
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
    <Section title="Latest updates" id="updates" className="border-t-2 border-sky/20">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <li key={p.id}>
            <PostCard post={p} />
          </li>
        ))}
      </ul>
      <Link href="/updates" className="btn mt-10">
        All updates <ArrowRightIcon />
      </Link>
    </Section>
  );
}
