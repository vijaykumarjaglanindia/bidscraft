import type { FeatureKey } from "./features";
import { FEATURES, FeatureIcon } from "./features";
import styles from "./FeatureNav.module.css";

// Vertical feature navigation for the left sidebar. Selects exactly one view
// at a time. Presentation only — the active key and selection handler are owned
// by the workspace.
export function FeatureNav({
  active,
  onSelect,
  badges,
  disabled,
}: {
  active: FeatureKey;
  onSelect: (key: FeatureKey) => void;
  // Optional numeric badge per feature (e.g. pending action count).
  badges?: Partial<Record<FeatureKey, number>>;
  disabled?: boolean;
}) {
  return (
    <nav className={styles.nav} aria-label="Features">
      {FEATURES.map((f) => {
        const isActive = f.key === active;
        const badge = badges?.[f.key];
        return (
          <button
            key={f.key}
            type="button"
            className={`${styles.item} ${isActive ? styles.itemActive : ""}`}
            onClick={() => onSelect(f.key)}
            disabled={disabled}
            aria-current={isActive ? "page" : undefined}
          >
            <span className={styles.rail} aria-hidden="true" />
            <span className={styles.icon}>
              <FeatureIcon feature={f.key} />
            </span>
            <span className={styles.label}>{f.label}</span>
            {typeof badge === "number" && badge > 0 ? (
              <span className={styles.badge} aria-label={`${badge} pending`}>
                {badge > 99 ? "99+" : badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
