import type { Metadata } from "next";
import Section from "@/components/Section";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd } from "@/lib/jsonld";
import { HOW_IT_WORKS_STEPS } from "@/lib/site";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "How it works — Connect, Review, Engage",
  description:
    "See how Marketing Autopilot works: connect your accounts, review AI-drafted changes in an approval queue, and engage with one tap. Nothing runs autonomously.",
  path: "/how-it-works",
});

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "How it works", path: "/how-it-works" },
        ])}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <p className="eyebrow">How it works</p>
          <h1>Connect. Review. Engage.</h1>
          <p className="lede">
            Marketing Autopilot does the work of a full marketing team, but it
            never acts alone. Here&rsquo;s the loop — and the safety model that
            keeps you in control.
          </p>
        </div>
      </section>

      <Section as="div">
        <div className={`${shared.featureGrid} ${shared.threeCol}`}>
          {HOW_IT_WORKS_STEPS.map((s) => (
            <div key={s.step} className={shared.feature}>
              <span className={shared.featureIcon}>{s.step}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        tone="muted"
        eyebrow="The approval queue"
        title="Every change waits for one tap"
        intro="The approval queue is the heart of the product. It's where the AI's work becomes your decision."
      >
        <div className={shared.prose}>
          <p>
            When any autopilot role runs — a daily media-buyer audit, a
            search-terms mining pass, a generated blog draft — it doesn&rsquo;t
            touch your live accounts. It writes up a proposed change and drops it
            into your approval queue with the full reasoning attached: what it
            found, what it recommends, and the expected impact.
          </p>
          <p>
            You review each item and approve with one tap, edit it first, or
            dismiss it. Approved changes ship immediately; everything else simply
            waits. Because each action is logged, you always have a complete,
            reversible history of what the autopilot did on your behalf.
          </p>
        </div>
      </Section>

      <Section
        eyebrow="ACTION_POLICY"
        title="Risk tiers, nothing autonomous"
        intro="Not every action carries the same risk. The autopilot classifies what it proposes and always keeps a human on the decision."
      >
        <div className={shared.safety}>
          <div className={shared.tier}>
            <span className={shared.tierTag}>Low risk</span>
            <h3>Reversible tweaks</h3>
            <p style={{ margin: 0 }}>
              Adding a negative keyword or a meta description. Proposed with
              reasoning, approved in one tap, trivially undone.
            </p>
          </div>
          <div className={shared.tier}>
            <span className={shared.tierTag}>Medium risk</span>
            <h3>Spend &amp; content</h3>
            <p style={{ margin: 0 }}>
              Budget shifts, new creative, published pages. Presented with the
              expected impact so you can weigh the trade-off before approving.
            </p>
          </div>
          <div className={shared.tier}>
            <span className={shared.tierTag}>High risk</span>
            <h3>Structural changes</h3>
            <p style={{ margin: 0 }}>
              Large budget moves or campaign restructures are flagged clearly and
              never bundled — they always get an explicit, separate approval.
            </p>
          </div>
        </div>
        <p style={{ marginTop: "1.75rem", maxWidth: "62ch" }}>
          The rule underneath all three tiers is the same: nothing is autonomous.
          The AI can propose anything, but only a human approval turns a proposal
          into a live change — and every live change stays logged and reversible.
        </p>
      </Section>

      <Cta />
    </>
  );
}
