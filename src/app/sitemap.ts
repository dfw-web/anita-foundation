import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { NAV_LINKS, SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  const pages: MetadataRoute.Sitemap = NAV_LINKS.map((l) => ({
    url: `${SITE_URL}${l.href === "/" ? "" : l.href}`,
    changeFrequency: l.href === "/updates" ? "weekly" : "monthly",
    priority: l.href === "/" ? 1 : 0.7,
  }));
  const updates: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE_URL}/updates/${p.id}`,
    lastModified: new Date(p.created_at),
    changeFrequency: "yearly",
    priority: 0.5,
  }));
  return [...pages, ...updates];
}
