import Link from "next/link";
import { PLANS, type Plan } from "@/lib/site";
import styles from "./PricingCards.module.css";

function Cta({ plan }: { plan: Plan }) {
  const external = plan.cta.href.startsWith("http");
  const cls = `btn ${plan.featured ? "btn-primary" : "btn-secondary"} ${styles.cta}`;
  return external ? (
    <a href={plan.cta.href} className={cls}>
      {plan.cta.label}
    </a>
  ) : (
    <Link href={plan.cta.href} className={cls}>
      {plan.cta.label}
    </Link>
  );
}

export default function PricingCards({ plans = PLANS }: { plans?: Plan[] }) {
  return (
    <div className={styles.grid}>
      {plans.map((plan) => (
        <div
          key={plan.id}
          className={`${styles.card} ${plan.featured ? styles.featured : ""}`}
        >
          {plan.note && (
            <span className={styles.note}>{plan.note}</span>
          )}
          <div className={styles.nameRow}>
            <h3 className={styles.name}>{plan.name}</h3>
            {plan.featured && (
              <span className={styles.trial}>7-day free trial</span>
            )}
          </div>
          <p className={styles.priceRow}>
            <span className={`${styles.price} mono tabnum`}>{plan.price}</span>
            {plan.period && (
              <span className={`${styles.period} mono`}>{plan.period}</span>
            )}
          </p>
          <p className={styles.billing}>{plan.billing}</p>
          <p className={styles.blurb}>{plan.blurb}</p>
          <Cta plan={plan} />
          <ul className={styles.features}>
            {plan.features.map((f) => (
              <li key={f}>
                <svg
                  className={styles.check}
                  width="16"
                  height="16"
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
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
