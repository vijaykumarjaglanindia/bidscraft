import { ReactNode } from "react";
import styles from "./Section.module.css";

type Props = {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  intro?: ReactNode;
  tone?: "default" | "muted";
  center?: boolean;
  id?: string;
  as?: "section" | "div";
};

/** Consistent vertical rhythm + optional section header with an amber rail. */
export default function Section({
  children,
  eyebrow,
  title,
  intro,
  tone = "default",
  center = false,
  id,
  as: Tag = "section",
}: Props) {
  return (
    <Tag
      id={id}
      className={`${styles.section} ${tone === "muted" ? styles.muted : ""}`}
    >
      <div className="container">
        {(eyebrow || title || intro) && (
          <div className={`${styles.head} ${center ? styles.center : ""}`}>
            {!center && <span className={styles.rail} aria-hidden="true" />}
            <div className={styles.headBody}>
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              {title && <h2 className={styles.title}>{title}</h2>}
              {intro && <div className={styles.intro}>{intro}</div>}
            </div>
          </div>
        )}
        {children}
      </div>
    </Tag>
  );
}
