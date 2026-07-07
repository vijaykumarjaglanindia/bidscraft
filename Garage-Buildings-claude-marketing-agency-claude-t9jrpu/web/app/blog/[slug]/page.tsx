import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import Cta from "@/components/Cta";
import { pageMetadata } from "@/lib/metadata";
import { blogPostingLd, breadcrumbLd } from "@/lib/jsonld";
import { getAllPosts, getPostBySlug, type PostBlock } from "@/content/posts";
import styles from "../blog.module.css";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const post = getPostBySlug(params.slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.date,
  });
}

function fmtDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function Block({ block }: { block: PostBlock }) {
  switch (block.type) {
    case "h2":
      return <h2>{block.text}</h2>;
    case "h3":
      return <h3>{block.text}</h3>;
    case "ul":
      return (
        <ul>
          {block.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      );
    default:
      return <p>{block.text}</p>;
  }
}

export default function BlogPost({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();

  const all = getAllPosts();
  const idx = all.findIndex((p) => p.slug === post.slug);
  const prev = idx < all.length - 1 ? all[idx + 1] : null;
  const next = idx > 0 ? all[idx - 1] : null;

  return (
    <>
      <JsonLd
        data={[
          blogPostingLd(post),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />

      <article className={styles.article}>
        <div className="container">
          <nav className={styles.articleMeta} aria-label="Breadcrumb">
            <Link href="/blog">Blog</Link>
          </nav>
          <header className={styles.articleHead}>
            <div className={styles.articleMeta}>
              <time dateTime={post.date}>{fmtDate(post.date)}</time>
              <span>·</span>
              <span>{post.readingMinutes} min read</span>
              <span>·</span>
              <span>{post.author}</span>
            </div>
            <h1>{post.title}</h1>
            <p className="lede" style={{ maxWidth: "70ch" }}>
              {post.description}
            </p>
          </header>

          <div className={`prose ${styles.articleBody}`}>
            {post.body.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>

          <nav className={styles.related} aria-label="More posts">
            <div className={styles.relLink}>
              {prev && (
                <>
                  <span className={styles.relLabel}>Previous</span>
                  <Link href={`/blog/${prev.slug}`}>{prev.title}</Link>
                </>
              )}
            </div>
            <div className={`${styles.relLink} ${styles.relNext}`}>
              {next && (
                <>
                  <span className={styles.relLabel}>Next</span>
                  <Link href={`/blog/${next.slug}`}>{next.title}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </article>

      <Cta />
    </>
  );
}
