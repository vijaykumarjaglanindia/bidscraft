import type { Metadata } from "next";
import Section from "@/components/Section";
import FaqList from "@/components/FaqList";
import Cta from "@/components/Cta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbLd, faqLd } from "@/lib/jsonld";
import { FAQS } from "@/lib/site";
import shared from "../shared.module.css";

export const metadata: Metadata = pageMetadata({
  title: "FAQ — Marketing Autopilot",
  description:
    "Answers about Marketing Autopilot: how human approval works, what credits are, supported ad channels, the SEO guarantee, AI visibility, trials and more.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
          faqLd(FAQS),
        ]}
      />

      <section className={shared.pageHero}>
        <div className="container">
          <p className="eyebrow">FAQ</p>
          <h1>Frequently asked questions</h1>
          <p className="lede">
            Everything about how the autopilot works, what stays human, and how
            you&rsquo;re billed.
          </p>
        </div>
      </section>

      <Section as="div">
        <FaqList items={FAQS} />
      </Section>

      <Cta />
    </>
  );
}
