import Icon from "@/ui-components/icons/Icon";
import styles from "./dataDisplay.module.css";

/**
 * Change vs previous period (Admin p.1 "↗ 12.4%  ↘ 3.1%  0.0%").
 * @param {number}  value
 * @param {string}  unit        "%" | "pt" | "s" | ""
 * @param {boolean} upIsGood    false for metrics where lower is better (avg wait, refund rate)
 */
export default function DeltaChip({ value, unit = "%", upIsGood = true, className = "" }) {
  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const good = direction === "flat" ? null : (direction === "up") === upIsGood;
  const tone = good === null ? "neutral" : good ? "success" : "danger";
  const text = `${Math.abs(value).toLocaleString("en-GB", { maximumFractionDigits: 1, minimumFractionDigits: unit === "%" ? 1 : 0 })}${unit === "pt" ? " pt" : unit}`;
  const label = direction === "flat" ? "No change" : `${direction === "up" ? "Up" : "Down"} ${text}`;
  return (
    <span className={`${styles.delta} ${styles[`tone_${tone}`]} tabular ${className}`} aria-label={label}>
      {direction !== "flat" && <Icon name={direction === "up" ? "deltaUp" : "deltaDown"} size={14} strokeWidth={2.2} />}
      {text}
    </span>
  );
}
