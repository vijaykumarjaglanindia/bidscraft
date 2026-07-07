import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { PRIMARY_NAV } from "@/lib/site";
import styles from "./Header.module.css";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label="Marketing Autopilot home">
          <Logo />
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          {PRIMARY_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={styles.link}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          <Link href="/login" className={styles.signin}>
            Sign in
          </Link>
          <Link href="/signup?plan=pro" className="btn btn-primary">
            Start free trial
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
