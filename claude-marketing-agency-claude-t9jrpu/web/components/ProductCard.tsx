import Link from "next/link";
import type { Product } from "@/lib/site";
import styles from "./ProductCard.module.css";

export default function ProductCard({ product }: { product: Product }) {
  const soon = product.status === "coming-soon";
  return (
    <Link href={product.href} className={styles.card}>
      <div className={styles.top}>
        <span className="eyebrow" style={{ margin: 0 }}>
          {product.eyebrow}
        </span>
        {soon && <span className="tag">Coming soon</span>}
        {!soon && (
          <span className={styles.live}>
            <span className={styles.dot} aria-hidden="true" /> Live
          </span>
        )}
      </div>
      <h3 className={styles.name}>{product.name}</h3>
      <p className={styles.tagline}>{product.tagline}</p>
      <p className={styles.summary}>{product.summary}</p>
      <span className={styles.more}>
        {soon ? "Join the waitlist" : "Explore"} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}
