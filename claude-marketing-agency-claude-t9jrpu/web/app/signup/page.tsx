import { Suspense } from "react";
import type { Metadata } from "next";
import SignupForm from "./SignupForm";
import styles from "./signup.module.css";

export const metadata: Metadata = {
  title: "Create your account — Marketing Autopilot",
  description:
    "Create your Marketing Autopilot account and put your growth on autopilot. Every change waits for your approval.",
  robots: { index: false, follow: false },
};

/** Friendly labels for the plans the pricing CTAs can hand off. */
const PLAN_LABELS: Record<string, string> = {
  trying: "Just trying it — $10 / week",
  pro: "Pro — 7-day free trial",
  seo: "SEO Autopilot — $599 / month",
};

export default function SignupPage({
  searchParams,
}: {
  searchParams?: { plan?: string };
}) {
  const planKey = searchParams?.plan?.trim() || "";
  const planLabel = planKey ? PLAN_LABELS[planKey] : undefined;

  return (
    <section className={styles.wrap}>
      <div className="container">
        <div className={styles.shell}>
          <p className={styles.eyebrow}>Get started</p>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.lede}>
            You&rsquo;re moments away from putting your marketing on autopilot.
          </p>

          {planLabel && (
            <p className={styles.planTag}>
              <span>Selected plan:</span> <b>{planLabel}</b>
            </p>
          )}

          <Suspense fallback={null}>
            <SignupForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
