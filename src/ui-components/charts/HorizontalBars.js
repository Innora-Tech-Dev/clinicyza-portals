import { formatNumber } from "./series";
import styles from "./charts.module.css";

/**
 * Horizontal bars (Admin p.1 "Italy 4,812 · Spain 3,560", Admin p.4 "GP check 38%").
 * items: [{ label, value }] · variant "navy" (default) or "violet"
 */
export default function HorizontalBars({ items, max, format = formatNumber, variant = "navy", valuePosition = "end" }) {
  const top = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className={`${styles.hbars} ${valuePosition === "top" ? styles.hbarsTop : ""}`}>
      {items.map((item) => (
        <li key={item.label} className={styles.hbarRow}>
          <span className={styles.hbarLabel}>{item.label}</span>
          <span
            className={styles.hbarTrack}
            role="meter"
            aria-label={item.label}
            aria-valuemin={0}
            aria-valuemax={top}
            aria-valuenow={item.value}
            aria-valuetext={String(format(item.value))}
          >
            <span className={`${styles.hbarFill} ${styles[`fill_${variant}`]}`} style={{ width: `${(item.value / top) * 100}%` }} />
          </span>
          <span className={`${styles.hbarValue} tabular`}>{format(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}
