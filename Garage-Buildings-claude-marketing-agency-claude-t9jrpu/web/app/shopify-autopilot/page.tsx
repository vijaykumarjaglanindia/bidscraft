import Link from "next/link";
import type { Metadata } from "next";
import Section from "@/components/Section";
import WaitlistForm from "@/components/WaitlistForm";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd } from "@/lib/jsonld";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Shopify Autopilot — Shopify SEO automation",
  description:
    "Shopify SEO automation is coming soon: AI that optimizes product pages, collection pages and merchandising — with human approval on every change. Join the waitlist.",
  path: "/shopify-autopilot",
});

export default function ShopifyPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Shopify Autopilot", path: "/shopify-autopilot" },
        ])}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <nav className={shared.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Shopify Autopilot</span>
          </nav>
          <span className="tag" style={{ marginBottom: "1rem" }}>
            Coming soon
          </span>
          <h1>Shopify SEO automation, on autopilot.</h1>
          <p className="lede">
            AI that optimizes your product pages, collection pages and
            merchandising — and queues every change for your approval, just like
            our paid ads and SEO autopilots. It&rsquo;s not live yet. Join the
            waitlist for early access.
          </p>
        </div>
      </section>

      <Section as="div">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "2.5rem",
            alignItems: "start",
          }}
          className={shared.featureGrid}
        >
          <div>
            <h2 style={{ marginBottom: "1.2rem" }}>What&rsquo;s coming</h2>
            <div className={shared.rolesGrid} style={{ gridTemplateColumns: "1fr" }}>
              <div className={shared.role}>
                <span>
                  <span className={shared.roleName}>Product SEO</span>
                  <span className={shared.roleDesc}>
                    AI-written titles, descriptions and structured data that help
                    each product page rank and get cited.
                  </span>
                </span>
              </div>
              <div className={shared.role}>
                <span>
                  <span className={shared.roleName}>Collection pages</span>
                  <span className={shared.roleDesc}>
                    On-page optimization and copy for collection pages that
                    capture category-level search intent.
                  </span>
                </span>
              </div>
              <div className={shared.role}>
                <span>
                  <span className={shared.roleName}>Merchandising</span>
                  <span className={shared.roleDesc}>
                    Data-driven suggestions for ordering, featuring and
                    cross-selling — proposed, never applied automatically.
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div>
            <h2 style={{ marginBottom: "1.2rem" }}>Get early access</h2>
            <WaitlistForm />
          </div>
        </div>
      </Section>

      <Section tone="muted" eyebrow="Meanwhile" title="Autopilots you can use today">
        <p style={{ maxWidth: "60ch" }}>
          While Shopify Autopilot is in the hangar, put your other channels on
          autopilot. <Link href="/paid-ads-autopilot">Paid Ads Autopilot</Link>{" "}
          runs your Google, Meta, TikTok and LinkedIn accounts, and{" "}
          <Link href="/seo-autopilot">SEO Autopilot</Link> handles technical SEO,
          content and links.
        </p>
      </Section>
    </>
  );
}
