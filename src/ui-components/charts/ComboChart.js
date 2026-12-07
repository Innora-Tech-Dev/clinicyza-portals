import { formatNumber } from "./series";
import styles from "./charts.module.css";

/**
 * Line + bar combo (Admin p.1 "Revenue · bookings", Admin p.8 dashboard).
 * @param {string[]} labels   x-axis labels
 * @param {number[]} bars     bar series (lavender-300) — e.g. bookings
 * @param {number[]} line     line series (navy) — e.g. revenue
 */
export default function ComboChart({ labels, bars, line, barLabel = "Bookings", lineLabel = "Revenue", height = 220, formatLine = formatNumber }) {
  const W = Math.max(labels.length * 48, 240);
  const H = height;
  const pad = { top: 16, bottom: 28 };
  const plotH = H - pad.top - pad.bottom;
  const step = W / labels.length;
  const barMax = Math.max(...bars, 1);
  const lineMax = Math.max(...line, 1);
  const lineMin = Math.min(...line, 0);
  const y = (v, max, min = 0) => pad.top + plotH - ((v - min) / (max - min || 1)) * plotH;
  const pts = line.map((v, i) => [step * i + step / 2, y(v, lineMax * 1.05, lineMin)]);
  const summary = labels.map((l, i) => `${l}: ${lineLabel} ${formatLine(line[i])}, ${barLabel} ${formatNumber(bars[i])}`).join("; ");

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={`${lineLabel} and ${barLabel}. ${summary}`}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1="0" x2={W} y1={pad.top + plotH * (1 - f)} y2={pad.top + plotH * (1 - f)} className={styles.grid} />
        ))}
        {bars.map((v, i) => {
          const h = (v / barMax) * plotH * 0.85;
          return (
            <rect key={`bar-${i}`} x={step * i + step * 0.22} y={pad.top + plotH - h} width={step * 0.56} height={h} rx="4" fill="var(--chart-3)">
              <title>{`${labels[i]} · ${barLabel}: ${formatNumber(v)}`}</title>
            </rect>
          );
        })}
        <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--chart-1)" strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map(([cx, cy], i) => (
          <circle key={`pt-${i}`} cx={cx} cy={cy} r="4" fill="var(--chart-1)">
            <title>{`${labels[i]} · ${lineLabel}: ${formatLine(line[i])}`}</title>
          </circle>
        ))}
        {labels.map((l, i) => (
          <text key={`x-${i}`} x={step * i + step / 2} y={H - 8} textAnchor="middle" className={styles.axis}>
            {l}
          </text>
        ))}
      </svg>
      <figcaption className={styles.legend}>
        <span><i className={styles.swatchLine} style={{ background: "var(--chart-1)" }} />{lineLabel}</span>
        <span><i className={styles.swatch} style={{ background: "var(--chart-3)" }} />{barLabel}</span>
      </figcaption>
    </figure>
  );
}
