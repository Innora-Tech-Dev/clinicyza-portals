import styles from "./clinical.module.css";

const FIELDS = [
  ["strength", "Strength"],
  ["form", "Form"],
  ["dose", "Dose"],
  ["frequency", "Frequency"],
  ["route", "Route"],
  ["duration", "Duration"],
  ["quantity", "Qty"],
  ["repeats", "Repeats"],
];

/**
 * Medication row editor (Doctor p.1). Controlled drugs show a badge and need extra fields
 * (quantity in words, prescriber ID, max 30-day supply) — spec §3.6.
 * med: { name, brand?, controlled?, strength, form, dose, frequency, route, duration, quantity, repeats }
 */
export default function MedicationRow({ med, onChange, readOnly = false, showHeader = false }) {
  const set = (key) => (e) => onChange?.({ ...med, [key]: e.target.value });
  return (
    <div className={styles.medBlock}>
      {showHeader && (
        <div className={`${styles.medGrid} ${styles.medHeader}`} aria-hidden="true">
          <span>Medication</span>
          {FIELDS.map(([, label]) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}
      <div className={`${styles.medGrid} ${med.controlled ? styles.medControlled : ""}`}>
        <span className={styles.medName}>
          <strong>{med.name}</strong>
          {med.controlled ? <span className={styles.controlledBadge}>Controlled</span> : med.brand && <small>{med.brand}</small>}
        </span>
        {FIELDS.map(([key, label]) => (
          <input
            key={key}
            className={styles.medInput}
            value={med[key] ?? ""}
            onChange={set(key)}
            readOnly={readOnly}
            aria-label={`${med.name} ${label}`}
          />
        ))}
      </div>
    </div>
  );
}
