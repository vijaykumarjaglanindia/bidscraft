import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Cta from "@/components/Cta";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd } from "@/lib/jsonld";
import { getAllPosts } from "@/content/posts";
import styles from "./blog.module.css";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Blog — Marketing Autopilot",
  description:
    "Guides on AI-run marketing: automated paid ads management, AI SEO autopilots, and getting your brand cited by AI answer engines like ChatGPT and Perplexity.",
  path: "/blog",
});

function fmtDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <p className="eyebrow">Blog</p>
          <h1>Notes from the flight deck</h1>
          <p className="lede">
            How AI is changing paid ads and SEO — and how to stay in control while
            you put the work on autopilot.
          </p>
        </div>
      </section>

      <section className={shared.pageHero} style={{ paddingTop: 0 }}>
        <div className="container">
          <div className={styles.list}>
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className={styles.post}
              >
                <time className={styles.meta} dateTime={post.date}>
                  {fmtDate(post.date)}
                </time>
                <div>
                  <h2 className={styles.postTitle}>{post.title}</h2>
                  <p className={styles.postDesc}>{post.description}</p>
                  <span className={styles.readmore}>
                    {post.readingMinutes} min read · Read →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Cta />
    </>
  );
}
