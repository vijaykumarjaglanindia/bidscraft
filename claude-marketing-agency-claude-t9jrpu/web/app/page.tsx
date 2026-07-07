import Link from "next/link";
import type { Metadata } from "next";
import Section from "@/components/Section";
import ProductCard from "@/components/ProductCard";
import PricingCards from "@/components/PricingCards";
import FaqList from "@/components/FaqList";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { faqLd } from "@/lib/jsonld";
import {
  PRODUCTS,
  PLANS,
  FAQS,
  HOW_IT_WORKS_STEPS,
  TRUST_LINE,
} from "@/lib/site";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Marketing Autopilot — Put growth on autopilot",
  description:
    "Claude AI runs your marketing on autopilot: it audits accounts, drafts creative and content, and queues every change for one-tap human approval. Nothing goes live without you.",
  path: "/",
});

// Live-console readouts (decorative — the product's own instrument panel).
const READOUTS = [
  { label: "Wasted spend cut", value: "$1,240", tone: "good" as const },
  { label: "Actions queued", value: "7", tone: "accent" as const },
  { label: "Credits", value: "418", tone: "plain" as const },
];

// Roster of autopilot roles, each with a live status.
const ROSTER = [
  { role: "Media-buyer audit", status: "RUNNING" as const },
  { role: "Search-terms mining", status: "DONE" as const },
  { role: "Ad-creative writer", status: "DONE" as const },
  { role: "SEO page generator", status: "QUEUED" as const },
  { role: "Backlink prospector", status: "QUEUED" as const },
];

const homeFaqs = FAQS.slice(0, 5);

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqLd(homeFaqs)} />

      {/* Hero */}
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className={styles.status}>
              <span className={styles.statusDot} aria-hidden="true" />
              Autopilot engaged
            </span>
            <h1 id="hero-title" className={styles.h1}>
              Put your growth on autopilot.
            </h1>
            <p className="lede">
              Marketing Autopilot is Claude AI that runs your marketing for you.
              It audits your accounts, drafts your creative and content, and
              queues every change for one-tap approval.
            </p>
            <p className={styles.trust}>{TRUST_LINE}</p>
            <div className={styles.heroCtas}>
              <Link href="/signup?plan=pro" className="btn btn-primary btn-lg">
                Start free trial
              </Link>
              <Link href="/how-it-works" className="btn btn-secondary btn-lg">
                See how it works
              </Link>
            </div>
            <p className={styles.heroMeta}>
              7-day free trial on Pro · or try it for $10/week · no autonomous
              changes
            </p>
          </div>

          {/* Live autopilot console — the product's own instrument panel. */}
          <div className={styles.console} aria-hidden="true">
            <div className={styles.consoleGlow} />
            <div className={styles.consoleBar}>
              <span className={styles.consoleTitle}>
                <span className={styles.consoleMark}>◇</span> Autopilot · Live
              </span>
              <span className={styles.lamp}>
                <span className={styles.lampDot} /> Engaged
              </span>
            </div>

            <div className={styles.readouts}>
              {READOUTS.map((r) => (
                <div key={r.label} className={styles.readout}>
                  <span className={styles.readoutLabel}>{r.label}</span>
                  <span
                    className={`${styles.readoutValue} ${styles[r.tone]} tabnum`}
                  >
                    {r.value}
                  </span>
                </div>
              ))}
            </div>

            <div className={styles.roster}>
              <div className={styles.scan} />
              <div className={styles.rosterHead}>
                <span>Roles</span>
                <span>1 running · 2 queued</span>
              </div>
              {ROSTER.map((row) => (
                <div key={row.role} className={styles.rosterRow}>
                  <span className={styles.rosterRole}>{row.role}</span>
                  <span
                    className={`${styles.rosterStatus} ${
                      styles[`st${row.status}`]
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Products */}
      <Section
        tone="muted"
        eyebrow="Two autopilots, one cockpit"
        title="AI that runs the work, humans who make the calls"
        intro="Pick the channels you want on autopilot. Each product line runs specialized roles and queues everything it does for your approval."
      >
        <div className={styles.productGrid}>
          {PRODUCTS.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </Section>

      {/* How it flies */}
      <Section
        eyebrow="How it flies"
        title="Connect. Review. Engage."
        intro="Three steps to a marketing team that never sleeps — and never acts without you."
      >
        <div className={styles.steps}>
          {HOW_IT_WORKS_STEPS.map((s) => (
            <div key={s.step} className={styles.step}>
              <span className={styles.stepNum}>{s.step}</span>
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p style={{ margin: 0 }}>{s.body}</p>
            </div>
          ))}
        </div>
        <div className={styles.teaserFoot}>
          <Link href="/how-it-works" className="btn btn-secondary">
            The approval queue &amp; safety model →
          </Link>
        </div>
      </Section>

      {/* Benefits / social proof */}
      <Section
        tone="muted"
        eyebrow="Why teams switch"
        title="More done, less watching dashboards"
      >
        <div className={styles.benefits}>
          <div className={styles.benefit}>
            <div className={`${styles.benefitStat} tabnum`}>24/7</div>
            <div className={styles.benefitLabel}>
              Daily audits and anomaly scans across every connected account — the
              work runs even when you don&rsquo;t.
            </div>
          </div>
          <div className={styles.benefit}>
            <div className={`${styles.benefitStat} tabnum`}>100%</div>
            <div className={styles.benefitLabel}>
              Human-approved. Every change waits in your queue with its reasoning
              attached. Nothing is autonomous.
            </div>
          </div>
          <div className={styles.benefit}>
            <div className={`${styles.benefitStat} tabnum`}>100+</div>
            <div className={styles.benefitLabel}>
              Pages generated and backlinks prospected per month on SEO Autopilot,
              with results guaranteed.
            </div>
          </div>
        </div>
      </Section>

      {/* Pricing teaser */}
      <Section
        eyebrow="Simple pricing"
        title="Start at $10 a week"
        intro="Try the autopilot on a single account, or go unlimited on Pro with a 7-day free trial. Credits meter the AI work you use, and unused Pro credits roll over 30 days."
      >
        <PricingCards plans={PLANS} />
        <div className={styles.teaserFoot}>
          <Link href="/pricing" className="btn btn-secondary">
            Compare all plans →
          </Link>
        </div>
      </Section>

      {/* FAQ teaser */}
      <Section
        tone="muted"
        eyebrow="Questions"
        title="The short version"
        intro={
          <>
            More detail on the <Link href="/faq">full FAQ</Link>.
          </>
        }
      >
        <FaqList items={homeFaqs} />
      </Section>

      <Cta />
    </>
  );
}
