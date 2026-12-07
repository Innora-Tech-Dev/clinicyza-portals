import { formatNumber, SERIES } from "./series";
import styles from "./charts.module.css";

/**
 * Stacked bars (Admin p.1 "stacked bar").
 * series: ["Completed", "Upcoming", …] · rows: [{ label, values: [n, n, …] }]
 */
export default function StackedBar({ series, rows, showLegend = true }) {
  return (
    <figure className={styles.figure}>
      <ul className={styles.stackRows}>
        {rows.map((row) => {
          const total = row.values.reduce((a, b) => a + b, 0) || 1;
          return (
            <li key={row.label} className={styles.stackRow}>
              {row.label && <span className={styles.hbarLabel}>{row.label}</span>}
              <span
                className={styles.stackTrack}
                role="img"
                aria-label={`${row.label ?? ""} ${series.map((s, i) => `${s} ${formatNumber(row.values[i])}`).join(", ")}`}
              >
                {row.values.map((v, i) => (
                  <span key={series[i]} style={{ width: `${(v / total) * 100}%`, background: SERIES[i % SERIES.length] }} title={`${series[i]}: ${formatNumber(v)}`} />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      {showLegend && (
        <figcaption className={styles.legend}>
          {series.map((s, i) => (
            <span key={s}>
              <i className={styles.swatch} style={{ background: SERIES[i % SERIES.length] }} />
              {s}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
