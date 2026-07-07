import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getAllPosts } from "@/content/posts";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/pricing", priority: 0.9, changeFrequency: "monthly" as const },
    {
      path: "/paid-ads-autopilot",
      priority: 0.9,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/seo-autopilot",
      priority: 0.9,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/shopify-autopilot",
      priority: 0.6,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/how-it-works",
      priority: 0.7,
      changeFrequency: "monthly" as const,
    },
    { path: "/blog", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" as const },
  ];

  const now = new Date();

  const routes: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const posts: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date + "T00:00:00Z"),
    changeFrequency: "yearly",
    priority: 0.7,
  }));

  return [...routes, ...posts];
}
