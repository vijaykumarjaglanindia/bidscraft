import Link from "next/link";
import type { Metadata } from "next";
import Section from "@/components/Section";
import PricingCards from "@/components/PricingCards";
import FaqList from "@/components/FaqList";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd, faqLd, productOfferLd } from "@/lib/jsonld";
import { PLANS, type Faq } from "@/lib/site";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Pricing — Marketing Autopilot",
  description:
    "Simple, usage-based pricing. Try the AI marketing autopilot for $10/week, go unlimited on Pro at $89/month with a free trial, or run full-service SEO at $599/month.",
  path: "/pricing",
});

const pricingFaqs: Faq[] = [
  {
    q: "How does billing work on the $10/week plan?",
    a: "The 'Just trying it' plan is billed weekly at $10 and includes starter credits and one ad account. After the included credits, you pay only for what you use.",
  },
  {
    q: "What happens after the Pro free trial?",
    a: "Pro includes a 7-day free trial. After it ends you're billed $89/month, which includes 450 credits, unlimited ad accounts, Claude chat over your data, priority runs and a weekly exec summary.",
  },
  {
    q: "What do credits pay for?",
    a: "A credit meters a unit of AI work — a role run, a generated page, or a backlink outreach. Pro includes 450 credits per month and unused credits roll over for 30 days.",
  },
  {
    q: "Is the SEO Autopilot guarantee real?",
    a: "Yes. On the $599/month SEO Autopilot plan we guarantee DA 40+ or your money back and 30%+ traffic growth, with 100+ backlinks and 100+ generated pages per month.",
  },
  {
    q: "Are prices in USD?",
    a: "Yes, all prices are in US dollars.",
  },
];

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]),
          faqLd(pricingFaqs),
          ...PLANS.filter((p) => p.priceValue > 0).map((p) =>
            productOfferLd({
              name: p.name,
              description: p.blurb,
              priceValue: p.priceValue,
              currency: p.currency,
              path: "/pricing",
            })
          ),
        ]}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <p className="eyebrow">Pricing</p>
          <h1>Pay for the work, not the seats.</h1>
          <p className="lede">
            Every plan queues changes for your approval — nothing goes live
            without you. Credits meter the AI work you actually use. Prices in
            USD.
          </p>
        </div>
      </section>

      <Section as="div">
        <PricingCards plans={PLANS} />
      </Section>

      <Section
        tone="muted"
        eyebrow="How credits work"
        title="One meter for all the AI work"
        intro="Instead of guessing at seats, you buy capacity. A credit is one unit of AI work — and Pro credits roll over so a quiet week is never wasted."
      >
        <div className={`${shared.featureGrid} ${shared.threeCol}`}>
          <div className={shared.feature}>
            <span className={shared.featureIcon}>1</span>
            <h3>A role run</h3>
            <p>
              Each scheduled job — a daily media-buyer audit, a search-terms
              mining pass, a PMax review — spends a credit when it runs.
            </p>
          </div>
          <div className={shared.feature}>
            <span className={shared.featureIcon}>2</span>
            <h3>A generated page</h3>
            <p>
              Every SEO page or blog draft the autopilot produces for your review
              is metered as work you can then approve and publish.
            </p>
          </div>
          <div className={shared.feature}>
            <span className={shared.featureIcon}>3</span>
            <h3>A backlink outreach</h3>
            <p>
              Prospecting and drafting an outreach to a real link opportunity
              counts as one unit of work.
            </p>
          </div>
        </div>
      </Section>

      <Section
        eyebrow="Pricing questions"
        title="Before you pick a plan"
        intro={
          <>
            See the <Link href="/faq">full FAQ</Link> for everything else.
          </>
        }
      >
        <FaqList items={pricingFaqs} />
      </Section>

      <Cta
        title="Try the autopilot risk-free."
        body="Start Pro with a 7-day free trial, or run a single account for $10 a week. Every change waits for your approval."
      />
    </>
  );
}
