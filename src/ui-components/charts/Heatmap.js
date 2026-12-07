import styles from "./charts.module.css";

const SCALE = ["var(--color-lavender-50)", "var(--color-lavender-200)", "var(--color-lavender-300)", "#9a7cf0", "var(--color-violet)", "var(--color-navy-900)"];

/**
 * Day × hour heatmap (Admin p.1 "Heatmap · day × hour", Admin p.8 peak hours).
 * values[row][col] numbers · rowLabels (e.g. Mon–Sun) · colLabels (e.g. 08–20)
 */
export default function Heatmap({ values, rowLabels, colLabels, unit = "bookings" }) {
  const flat = values.flat();
  const max = Math.max(...flat, 1);
  const level = (v) => Math.min(SCALE.length - 1, Math.round((v / max) * (SCALE.length - 1)));
  return (
    <figure className={styles.figure}>
      <div className={styles.heatmap} style={{ gridTemplateColumns: `auto repeat(${colLabels.length}, minmax(0, 1fr))` }} role="table" aria-label={`Heatmap of ${unit}`}>
        <span role="row" className={styles.heatRow}>
          <span role="columnheader" />
          {colLabels.map((c) => (
            <span key={c} role="columnheader" className={styles.heatColLabel}>{c}</span>
          ))}
        </span>
        {values.map((row, r) => (
          <span key={rowLabels[r]} role="row" className={styles.heatRow}>
            <span role="rowheader" className={styles.heatRowLabel}>{rowLabels[r]}</span>
            {row.map((v, c) => (
              <span
                key={colLabels[c]}
                role="cell"
                className={styles.heatCell}
                style={{ background: SCALE[level(v)] }}
                title={`${rowLabels[r]} ${colLabels[c]}: ${v} ${unit}`}
                aria-label={`${rowLabels[r]} ${colLabels[c]}: ${v} ${unit}`}
              />
            ))}
          </span>
        ))}
      </div>
      <figcaption className={styles.heatLegend}>
        Fewer
        {SCALE.slice(1).map((s) => (
          <i key={s} style={{ background: s }} />
        ))}
        More
      </figcaption>
    </figure>
  );
}
