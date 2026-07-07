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
  APP_URL,
} from "@/lib/site";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Marketing Autopilot — Put growth on autopilot",
  description:
    "Claude AI runs your marketing on autopilot: it audits accounts, drafts creative and content, and queues every change for one-tap human approval. Nothing goes live without you.",
  path: "/",
});

const QUEUE = [
  { icon: "AD", label: "Pause 3 wasteful search terms", meta: "Google Ads · saves ~$240/wk" },
  { icon: "SEO", label: "Publish blog draft: AI visibility", meta: "SEO · 1,240 words, ready" },
  { icon: "AD", label: "New Meta creative — 4 variations", meta: "Meta · awaiting review" },
];

const homeFaqs = FAQS.slice(0, 5);

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqLd(homeFaqs)} />

      {/* Hero */}
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`container ${styles.heroGrid}`}>
          <div>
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
              <a href={`${APP_URL}/signup?plan=pro`} className="btn btn-primary">
                Start free trial
              </a>
              <Link href="/how-it-works" className="btn btn-secondary">
                See how it works
              </Link>
            </div>
            <p className={styles.heroMeta}>
              7-day free trial on Pro · or try it for $10/week · no autonomous
              changes
            </p>
          </div>

          {/* Flight-deck approval queue visual */}
          <div className={styles.panel} aria-hidden="true">
            <div className={styles.panelHead}>
              <span className={styles.panelTitle}>Approval queue</span>
              <span className={styles.panelTitle}>3 pending</span>
            </div>
            <div className={styles.queue}>
              {QUEUE.map((q) => (
                <div key={q.label} className={styles.queueItem}>
                  <span className={styles.queueIcon}>{q.icon}</span>
                  <span className={styles.queueBody}>
                    <span className={styles.queueLabel}>{q.label}</span>
                    <br />
                    <span className={styles.queueMeta}>{q.meta}</span>
                  </span>
                  <span className={styles.approve}>Approve</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Products */}
      <Section
        tone="muted"
        eyebrow="Three autopilots, one cockpit"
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
