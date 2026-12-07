import Icon from "@/ui-components/icons/Icon";
import styles from "./table.module.css";

const OPTIONS = [
  { value: "comfortable", label: "Comfortable", short: "56", icon: "rowsComfortable" },
  { value: "compact", label: "Compact", short: "40", icon: "rowsCompact" },
];

/** Row density: Comfortable 56px / Compact 40px (spec §2, Admin p.1). */
export default function DensityToggle({ value, onChange }) {
  return (
    <div className={styles.density} role="radiogroup" aria-label="Row density">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={`${styles.densityOption} ${value === o.value ? styles.densityActive : ""}`}
          onClick={() => onChange(o.value)}
          title={`${o.label} ${o.short}`}
        >
          <Icon name={o.icon} size={16} />
          <span className={styles.densityLabel}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
