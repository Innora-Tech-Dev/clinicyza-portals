import Icon from "@/ui-components/icons/Icon";
import styles from "./call.module.css";

const QUALITY = { good: { label: "Good connection", bars: 3 }, warning: { label: "Weak connection", bars: 2 }, bad: { label: "Poor connection", bars: 1 } };

/** Title, live timer, connection quality and "Encrypted · not recorded" (Patient p.18, Doctor p.17). */
export default function CallTopBar({ title, subtitle, chips, elapsed, quality = "good", live = true }) {
  const q = QUALITY[quality] ?? QUALITY.good;
  return (
    <header className={styles.topBar}>
      <span className={styles.logo} aria-hidden="true">
        <Icon name="logo" size={20} />
      </span>
      <div className={styles.topTitle}>
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {chips}
      <div className={styles.topRight}>
        {elapsed && (
          <span className={styles.timer}>
            {live && <i className={styles.recDot} aria-hidden="true" />}
            <span className="tabular" data-testid="call-timer">{elapsed}</span>
          </span>
        )}
        <span className={`${styles.quality} ${styles[`q_${quality}`] ?? ""}`} aria-label={q.label}>
          <span className={styles.bars} aria-hidden="true">
            {[1, 2, 3].map((b) => (
              <i key={b} className={b <= q.bars ? styles.barOn : ""} style={{ height: 3 + b * 4 }} />
            ))}
          </span>
          <span className={styles.hideSm}>{q.label}</span>
        </span>
        <span className={`${styles.secure} ${styles.hideSm}`}>
          <Icon name="lock" size={14} /> Encrypted · not recorded
        </span>
      </div>
    </header>
  );
}
