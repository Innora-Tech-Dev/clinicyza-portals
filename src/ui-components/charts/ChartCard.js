import styles from "./charts.module.css";

/** Card frame for a chart: title, optional meta / actions on the right (e.g. a 7D/30D segmented). */
export default function ChartCard({ title, meta, actions, children, className = "" }) {
  return (
    <section className={`${styles.card} ${className}`}>
      <header className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{title}</h3>
        {meta && <span className={styles.cardMeta}>{meta}</span>}
        {actions}
      </header>
      {children}
    </section>
  );
}
