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

// Static-export safe: the selected-plan tag is read client-side inside
// SignupForm (via useSearchParams), so this page has no request-time inputs.
export default function SignupPage() {
  return (
    <section className={styles.wrap}>
      <div className="container">
        <div className={styles.shell}>
          <p className={styles.eyebrow}>Get started</p>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.lede}>
            You&rsquo;re moments away from putting your marketing on autopilot.
          </p>

          <Suspense fallback={null}>
            <SignupForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
