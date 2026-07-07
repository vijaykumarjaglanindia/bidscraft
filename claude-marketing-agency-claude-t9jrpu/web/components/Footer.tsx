import Link from "next/link";
import Logo from "./Logo";
import { FOOTER_NAV, TRUST_LINE } from "@/lib/site";
import styles from "./Footer.module.css";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brandCol}>
          <Logo />
          <p className={styles.trust}>{TRUST_LINE}</p>
          <p className={styles.built}>
            <span className={styles.dot} aria-hidden="true" /> Built on Claude
          </p>
        </div>

        <nav className={styles.cols} aria-label="Footer">
          {FOOTER_NAV.map((col) => (
            <div key={col.title} className={styles.col}>
              <h2 className={styles.colTitle}>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={`container ${styles.legal}`}>
        <span>© {year} Marketing Autopilot. All rights reserved.</span>
        <span className="mono">Prices in USD.</span>
      </div>
    </footer>
  );
}
