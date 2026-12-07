"use client";

import Icon from "@/ui-components/icons/Icon";
import styles from "./care.module.css";

/**
 * Time-slot picker (Patient p.2, p.10): day strip + slot grid in the patient's timezone.
 * days: [{ key, weekday, day, disabled? }] · slots: [{ time, taken? }]
 */
export default function TimeSlotPicker({ days, day, onDay, slots, value, onChange, timezoneLabel }) {
  return (
    <div className={styles.slotPicker}>
      <div className={styles.slotDays} role="radiogroup" aria-label="Day">
        {days.map((d) => (
          <button
            key={d.key}
            type="button"
            role="radio"
            aria-checked={d.key === day}
            disabled={d.disabled}
            className={`${styles.slotDay} ${d.key === day ? styles.slotDayOn : ""}`}
            onClick={() => onDay?.(d.key)}
          >
            <small>{d.weekday}</small>
            <strong>{d.day}</strong>
          </button>
        ))}
      </div>
      <div className={styles.slotGrid} role="radiogroup" aria-label="Time">
        {slots.map((s) => (
          <button
            key={s.time}
            type="button"
            role="radio"
            aria-checked={s.time === value}
            disabled={s.taken}
            aria-label={s.taken ? `${s.time} unavailable` : s.time}
            className={`${styles.slot} ${s.time === value ? styles.slotOn : ""} ${s.taken ? styles.slotTaken : ""} tabular`}
            onClick={() => onChange?.(s.time)}
          >
            {s.time}
          </button>
        ))}
      </div>
      {timezoneLabel && (
        <p className={styles.slotTz}>
          <Icon name="globe" size={16} />
          Times shown in your timezone · {timezoneLabel}
        </p>
      )}
    </div>
  );
}
