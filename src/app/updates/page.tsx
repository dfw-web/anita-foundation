import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PostCard } from "@/components/PostCard";
import { PageHero, Section } from "@/components/Section";
import { getPublishedPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Updates",
  description: "Updates and pictures from Anita Puzenyui Foundation.",
  alternates: { canonical: "/updates" },
};

export default async function UpdatesPage() {
  const posts = await getPublishedPosts();
  return (
    <>
      <PageHero title="Updates" />
      <Section revealContent={false}>
        {posts.length === 0 ? (
          <p className="reveal text-xl">Updates coming soon.</p>
        ) : (
          <ul className="reveal-group grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.id} className="reveal-step" style={{ "--i": i } as CSSProperties}>
                <PostCard post={p} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
