import Link from "next/link";
import type { Metadata } from "next";
import Section from "@/components/Section";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd } from "@/lib/jsonld";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Paid Ads Autopilot — AI media buyer",
  description:
    "AI Google Ads management, automated PPC and an AI media buyer for Meta, TikTok and LinkedIn. Daily audits, anomaly scans and ad creation — queued for your approval.",
  path: "/paid-ads-autopilot",
});

const ROLES = [
  {
    name: "Daily media-buyer audit",
    desc: "Scans Google Ads and Meta every day for wasted spend, pacing problems and the highest-leverage optimizations.",
  },
  {
    name: "Daily early-warning scan",
    desc: "A fast anomaly check that only speaks up when something needs you today — spend spikes, conversion drops, disapprovals, broken tracking.",
  },
  {
    name: "Weekly search-terms mining",
    desc: "Separates converting intent from off-intent traffic and proposes negatives and exact-match promotions.",
  },
  {
    name: "Weekly PMax review",
    desc: "Checks asset-group strength, search-theme leakage and budget/tCPA guidance for Performance Max.",
  },
  {
    name: "Creative analysis",
    desc: "Finds winning and fatiguing creative across Meta and Google and briefs the next round.",
  },
  {
    name: "Ad-creative writing",
    desc: "Drafts responsive search ads and Meta primary text, headlines and hooks grounded in your verified claims.",
  },
  {
    name: "Competitor research",
    desc: "Live intel on competitors' offers, ad angles and positioning gaps you can exploit.",
  },
  {
    name: "Weekly exec summary",
    desc: "A plain-English digest of results, actions taken and pending, and what to do next.",
  },
];

const CHANNELS = ["Google Ads", "Meta", "TikTok", "LinkedIn", "& more"];

const PAID_QUEUE = [
  {
    chan: "GADS",
    label: "Pause 3 wasteful search terms",
    meta: "saves ~$240/wk · low risk",
  },
  {
    chan: "META",
    label: "New creative — 4 variations",
    meta: "awaiting review · medium risk",
  },
  {
    chan: "GADS",
    label: "Shift $600 budget to top ad group",
    meta: "expected +12% ROAS · flagged",
  },
];

export default function PaidAdsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Paid Ads Autopilot", path: "/paid-ads-autopilot" },
        ])}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <nav className={shared.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Paid Ads Autopilot</span>
          </nav>
          <p className="eyebrow">Paid Ads Autopilot</p>
          <h1>An AI media buyer for every channel.</h1>
          <p className="lede">
            AI Google Ads management and automated PPC across Meta, TikTok and
            LinkedIn. The autopilot audits your accounts daily, mines search
            terms, reviews Performance Max and writes creative — then queues
            every change for one-tap approval.
          </p>
          <div className={shared.heroCtas}>
            <Link href="/signup?plan=pro" className="btn btn-primary">
              Start free trial
            </Link>
            <Link href="/pricing" className="btn btn-secondary">
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <Section
        eyebrow="What it does"
        title="A full media-buying team, running every day"
        intro="Paid Ads Autopilot isn't one model guessing — it's a set of specialized roles, each doing a real media-buyer's job and proposing concrete actions."
      >
        <div className={shared.rolesGrid}>
          {ROLES.map((r) => (
            <div key={r.name} className={shared.role}>
              <svg
                className={shared.roleTick}
                width="18"
                height="18"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  d="M5 10.5l3 3 7-7.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                <span className={shared.roleName}>{r.name}</span>
                <span className={shared.roleDesc}>{r.desc}</span>
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="muted" eyebrow="Channels" title="Where it runs">
        <div className={shared.channels}>
          {CHANNELS.map((c) => (
            <span key={c} className={shared.channel}>
              {c}
            </span>
          ))}
        </div>
        <p style={{ marginTop: "1.5rem", maxWidth: "60ch" }}>
          Connect one account or all of them. On Pro you can run unlimited ad
          accounts and chat with Claude directly about performance, spend and
          the changes waiting in your queue.
        </p>
      </Section>

      <Section
        eyebrow="The approval queue"
        title="Every change waits for your tap"
        intro="An AI that can spend money needs a human on the trigger. Each proposed change lands in your queue with the channel, expected impact and risk tier attached."
      >
        <div className={shared.splitMock}>
          <div className={shared.prose}>
            <p>
              Audits, negatives, bid moves and creative all arrive as reviewable
              items — never silent live changes. Low-risk tweaks are one tap;
              larger budget moves are flagged and never bundled. Every approved
              action is logged and reversible.
            </p>
            <p style={{ marginBottom: 0 }}>
              <Link href="/how-it-works">See the full safety model →</Link>
            </p>
          </div>
          <div className={shared.queueMock} aria-hidden="true">
            <div className={shared.queueMockHead}>
              <span>Approval queue</span>
              <span className={shared.queueMockPending}>3 pending</span>
            </div>
            <div className={shared.queueList}>
              {PAID_QUEUE.map((q) => (
                <div key={q.label} className={shared.queueItem}>
                  <span className={shared.queueChan}>{q.chan}</span>
                  <span className={shared.queueBody}>
                    <span className={shared.queueLabel}>{q.label}</span>
                    <span className={shared.queueMeta}>{q.meta}</span>
                  </span>
                  <span className={shared.queueApprove}>Approve</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section
        tone="muted"
        eyebrow="Safety model"
        title="Nothing goes live without you"
        intro="Every optimization moves through the same three stages — the AI proposes, you approve, and anything can be reversed."
      >
        <div className={shared.safety}>
          <div className={shared.tier}>
            <span className={shared.tierTag}>Propose</span>
            <h3>The AI drafts</h3>
            <p style={{ margin: 0 }}>
              Every audit, negative, bid change and creative variation is written
              up with its reasoning — but not applied.
            </p>
          </div>
          <div className={shared.tier}>
            <span className={shared.tierTag}>Approve</span>
            <h3>You decide</h3>
            <p style={{ margin: 0 }}>
              Changes wait in your approval queue. Approve with one tap, edit, or
              dismiss. Nothing is autonomous.
            </p>
          </div>
          <div className={shared.tier}>
            <span className={shared.tierTag}>Reverse</span>
            <h3>Always reversible</h3>
            <p style={{ margin: 0 }}>
              Every approved action is logged, so you can review the history and
              roll a change back at any time.
            </p>
          </div>
        </div>
      </Section>

      <Cta
        title="Give your accounts an AI media buyer."
        body="Start a 7-day free trial on Pro and connect unlimited ad accounts. Every optimization waits for your approval."
      />
    </>
  );
}
