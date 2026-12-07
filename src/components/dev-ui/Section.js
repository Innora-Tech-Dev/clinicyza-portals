import styles from "./devUi.module.css";

/** A titled block on /dev/ui with an optional design-page reference. */
export default function Section({ id, title, refs, children }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <header className={styles.sectionHead}>
        <h2 id={`${id}-title`}>{title}</h2>
        {refs && <span className={styles.refs}>{refs}</span>}
      </header>
      {children}
    </section>
  );
}

export function Demo({ label, children, wide = false }) {
  return (
    <div className={`${styles.demo} ${wide ? styles.demoWide : ""}`}>
      {label && <p className={styles.demoLabel}>{label}</p>}
      <div className={styles.demoBody}>{children}</div>
    </div>
  );
}
