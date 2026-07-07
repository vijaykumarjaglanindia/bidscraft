import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section
      className="container"
      style={{ paddingBlock: "clamp(4rem, 12vw, 8rem)", textAlign: "center" }}
    >
      <p className="eyebrow" style={{ justifyContent: "center" }}>
        Error 404
      </p>
      <h1>Off the flight path.</h1>
      <p className="lede" style={{ marginInline: "auto" }}>
        The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.
        Let&rsquo;s get you back on course.
      </p>
      <div
        style={{
          display: "flex",
          gap: "0.8rem",
          justifyContent: "center",
          marginTop: "2rem",
          flexWrap: "wrap",
        }}
      >
        <Link href="/" className="btn btn-primary">
          Back to home
        </Link>
        <Link href="/pricing" className="btn btn-secondary">
          See pricing
        </Link>
      </div>
    </section>
  );
}
