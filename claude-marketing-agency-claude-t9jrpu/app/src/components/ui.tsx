import type { ReactNode } from "react";
import styles from "./ui.module.css";

type NoticeKind = "error" | "success" | "info" | "warn";

const ICONS: Record<NoticeKind, string> = {
  error: "!",
  success: "✓",
  info: "i",
  warn: "▲",
};

export function Notice({
  kind,
  children,
}: {
  kind: NoticeKind;
  children: ReactNode;
}) {
  // Errors are assertive so a screen reader interrupts and announces them (a
  // failed save/approve/send must not be missed); other notices are polite.
  const isError = kind === "error";
  return (
    <div
      className={`${styles.notice} ${styles[kind]}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <span className={styles.icon} aria-hidden="true">
        {ICONS[kind]}
      </span>
      <span>{children}</span>
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${styles.card} ${className ?? ""}`}>{children}</section>
  );
}

export function SectionHead({
  title,
  hint,
  right,
  eyebrow,
}: {
  title: string;
  hint?: string;
  right?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className={styles.sectionHead}>
      <div className={styles.sectionHeadMain}>
        <span className={styles.sectionRail} aria-hidden="true" />
        <div>
          {eyebrow ? (
            <div className={styles.sectionEyebrow}>{eyebrow}</div>
          ) : null}
          <div className={styles.sectionTitle}>{title}</div>
          {hint ? <div className={styles.sectionHint}>{hint}</div> : null}
        </div>
      </div>
      {right ? <div className={styles.sectionRight}>{right}</div> : null}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <label className={styles.field} htmlFor={htmlFor}>
      <span className={styles.fieldLabel}>{label}</span>
      {children}
    </label>
  );
}

export function Spinner() {
  return <span className={styles.spinner} aria-hidden="true" />;
}

export { styles as uiStyles };
