import Link from "next/link";
import { APP_URL } from "@/lib/site";
import styles from "./Cta.module.css";

type Props = {
  title?: string;
  body?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
};

/** Final call-to-action band, reused across pages. */
export default function Cta({
  title = "Put your growth on autopilot.",
  body = "Start a 7-day free trial of Pro, or try the autopilot for $10 a week. Nothing goes live without you.",
  primaryLabel = "Start free trial",
  primaryHref = `${APP_URL}/signup?plan=pro`,
  secondaryLabel = "See pricing",
  secondaryHref = "/pricing",
}: Props) {
  const isExternal = (href: string) => href.startsWith("http");

  return (
    <section className={styles.wrap} aria-label="Get started">
      <div className="container">
        <div className={styles.card}>
          <div className={styles.grid}>
            <div>
              <span className={styles.status} aria-hidden="true">
                <span className={styles.dot} /> Autopilot engaged
              </span>
              <h2 className={styles.title}>{title}</h2>
              <p className={styles.body}>{body}</p>
            </div>
            <div className={styles.actions}>
              {isExternal(primaryHref) ? (
                <a href={primaryHref} className="btn btn-primary">
                  {primaryLabel}
                </a>
              ) : (
                <Link href={primaryHref} className="btn btn-primary">
                  {primaryLabel}
                </Link>
              )}
              {isExternal(secondaryHref) ? (
                <a href={secondaryHref} className="btn btn-secondary">
                  {secondaryLabel}
                </a>
              ) : (
                <Link href={secondaryHref} className="btn btn-secondary">
                  {secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
