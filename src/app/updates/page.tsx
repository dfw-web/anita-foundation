import type { Metadata } from "next";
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
      <Section>
        {posts.length === 0 ? (
          <p className="text-xl">Updates coming soon.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.id}>
                <PostCard post={p} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
