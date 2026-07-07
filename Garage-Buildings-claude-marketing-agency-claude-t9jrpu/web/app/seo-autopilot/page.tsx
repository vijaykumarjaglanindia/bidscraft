import Link from "next/link";
import type { Metadata } from "next";
import Section from "@/components/Section";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd } from "@/lib/jsonld";
import { APP_URL } from "@/lib/site";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "SEO Autopilot — Automated AI SEO",
  description:
    "AI SEO autopilot for automated SEO: technical audits, AI content generation, backlink prospecting and AI visibility. DA 40+ and 30%+ traffic growth guaranteed.",
  path: "/seo-autopilot",
});

const CAPABILITIES = [
  {
    icon: "TA",
    title: "Technical & on-page audits",
    body: "Crawls your key pages and flags indexation, speed, meta and schema issues — prioritized by impact and effort so the fixes that matter ship first.",
  },
  {
    icon: "BL",
    title: "AI content generation",
    body: "Researches a target topic live and produces full, SEO-structured blog drafts — title, meta, outline, body and internal-link suggestions — ready for your review.",
  },
  {
    icon: "LK",
    title: "Backlink prospecting",
    body: "Finds relevant, reachable link opportunities — directories, resource pages, partners, digital-PR angles — with contact paths and tailored outreach drafts.",
  },
  {
    icon: "AI",
    title: "AI visibility",
    body: "Tracks how your brand shows up inside AI answer engines like ChatGPT and Perplexity, and recommends the content and schema changes that make you more citable.",
  },
];

const GUARANTEES = [
  { stat: "DA 40+", label: "guaranteed or your money back" },
  { stat: "30%+", label: "traffic growth guaranteed" },
  { stat: "100+", label: "backlinks per month" },
  { stat: "100+", label: "pages generated per month" },
];

export default function SeoPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "SEO Autopilot", path: "/seo-autopilot" },
        ])}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <nav className={shared.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>SEO Autopilot</span>
          </nav>
          <p className="eyebrow">SEO Autopilot · $599 / month</p>
          <h1>Automated SEO, from audit to backlink.</h1>
          <p className="lede">
            An AI SEO autopilot that runs technical audits, generates content,
            prospects backlinks and tracks your visibility in AI answer engines —
            all queued for your approval. On the $599 tier, growth is guaranteed.
          </p>
          <div className={shared.heroCtas}>
            <a
              href={`${APP_URL}/signup?plan=seo-autopilot`}
              className="btn btn-primary"
            >
              Start growing
            </a>
            <Link href="/pricing" className="btn btn-secondary">
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <Section
        eyebrow="What it does"
        title="Four SEO roles, running every month"
        intro="Each role is a specialist. Together they keep the recurring work moving so your backlog stops growing."
      >
        <div className={shared.featureGrid}>
          {CAPABILITIES.map((c) => (
            <div key={c.title} className={shared.feature}>
              <span className={shared.featureIcon}>{c.icon}</span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        tone="muted"
        eyebrow="The guarantee"
        title="Results, not just reports"
        intro="The $599/month SEO Autopilot plan commits to concrete outcomes. The AI fully manages your on-site optimization."
      >
        <div className={shared.guarantees}>
          {GUARANTEES.map((g) => (
            <div key={g.label} className={shared.guarantee}>
              <span className={`${shared.guaranteeStat} tabnum`}>{g.stat}</span>
              <span>{g.label}</span>
            </div>
          ))}
        </div>
        <p style={{ marginTop: "1.5rem", maxWidth: "60ch" }}>
          AI fully manages your on-site optimization — meta, structure, internal
          links and schema — while every change still passes through your
          approval queue and stays reversible.
        </p>
      </Section>

      <Section
        eyebrow="AI visibility"
        title="Get cited by the answer engines"
        intro="Search is shifting from blue links to synthesized answers. SEO Autopilot measures how you show up in AI assistants and closes the gap."
      >
        <div className={`${shared.featureGrid} ${shared.threeCol}`}>
          <div className={shared.feature}>
            <h3>Measure</h3>
            <p>
              Runs the buying-intent queries real prospects ask ChatGPT and
              Perplexity, and records whether — and how — your brand appears.
            </p>
          </div>
          <div className={shared.feature}>
            <h3>Recommend</h3>
            <p>
              Identifies the content and schema changes that make a model more
              likely to cite you as an authoritative source.
            </p>
          </div>
          <div className={shared.feature}>
            <h3>Publish</h3>
            <p>
              Drafts the pages and structured data needed, then queues them for
              your approval — the same human-in-the-loop safety model throughout.
            </p>
          </div>
        </div>
        <p style={{ marginTop: "1.5rem" }}>
          <Link href="/blog/ai-visibility-getting-cited-by-chatgpt-and-perplexity">
            Read: getting cited by ChatGPT &amp; Perplexity →
          </Link>
        </p>
      </Section>

      <Cta
        title="Put your SEO on autopilot."
        body="Start the $599/month SEO Autopilot with results guaranteed — DA 40+ or your money back, 30%+ traffic growth, 100+ pages and backlinks a month."
        primaryLabel="Start growing"
        primaryHref={`${APP_URL}/signup?plan=seo-autopilot`}
      />
    </>
  );
}
