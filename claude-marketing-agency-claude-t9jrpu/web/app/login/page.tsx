import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Sign in — Marketing Autopilot",
  description: "Sign in to your Marketing Autopilot account.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <section className={styles.wrap}>
      <div className="container">
        <div className={styles.shell}>
          <p className={styles.eyebrow}>Welcome back</p>
          <h1 className={styles.title}>Sign in</h1>
          <p className={styles.lede}>
            Pick up where the autopilot left off.
          </p>
          <LoginForm />
        </div>
      </div>
    </section>
  );
}
