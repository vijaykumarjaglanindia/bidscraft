import type { Faq } from "@/lib/site";
import styles from "./FaqList.module.css";

/** Accessible FAQ using native <details>/<summary> — no client JS required. */
export default function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className={styles.list}>
      {items.map((item) => (
        <details key={item.q} className={styles.item}>
          <summary className={styles.q}>
            <span>{item.q}</span>
            <span className={styles.icon} aria-hidden="true" />
          </summary>
          <div className={styles.a}>
            <p>{item.a}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
