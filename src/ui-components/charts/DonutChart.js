import { formatNumber, SERIES } from "./series";
import styles from "./charts.module.css";

/**
 * Donut (Admin p.1, p.8 status donut; Patient p.5 visits).
 * segments: [{ label, value, color? }]
 */
export default function DonutChart({ segments, size = 160, thickness = 22, centerValue, centerLabel, legend = true }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const offsets = segments.map((_, i) => segments.slice(0, i).reduce((s, x) => s + (x.value / total) * c, 0));
  const summary = segments.map((s) => `${s.label} ${formatNumber(s.value)} (${Math.round((s.value / total) * 100)}%)`).join(", ");

  return (
    <figure className={styles.donutWrap}>
      <div className={styles.donut} style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={summary}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-lavender-50)" strokeWidth={thickness} />
          {segments.map((s, i) => {
            const len = (s.value / total) * c;
            return (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color ?? SERIES[i % SERIES.length]}
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
                strokeDashoffset={-offsets[i]}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              >
                <title>{`${s.label}: ${formatNumber(s.value)}`}</title>
              </circle>
            );
          })}
        </svg>
        {centerValue != null && (
          <span className={styles.donutCenter}>
            <strong className="tabular">{centerValue}</strong>
            {centerLabel && <small>{centerLabel}</small>}
          </span>
        )}
      </div>
      {legend && (
        <figcaption className={styles.donutLegend}>
          {segments.map((s, i) => (
            <span key={s.label}>
              <i className={styles.swatch} style={{ background: s.color ?? SERIES[i % SERIES.length] }} />
              {s.label} · <span className="tabular">{formatNumber(s.value)}</span>
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
