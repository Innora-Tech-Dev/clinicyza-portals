"use client";

import styles from "./clinical.module.css";

/**
 * Day chips with booking counts (Doctor p.1 "WED 13 · 4 booked / TODAY 14 / FRI 15 Selected").
 * days: [{ key, weekday, day, note, today? }]
 */
export function DaySlotChips({ days, value, onChange }) {
  return (
    <div className={styles.dayChips} role="radiogroup" aria-label="Day">
      {days.map((d) => {
        const selected = d.key === value;
        return (
          <button
            key={d.key}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`${styles.dayChip} ${d.today ? styles.dayToday : ""} ${selected ? styles.daySelected : ""}`}
            onClick={() => onChange?.(d.key)}
          >
            <span className={styles.dayWeek}>{d.today ? "Today" : d.weekday}</span>
            <span className={styles.dayNum}>{d.day}</span>
            <span className={styles.dayNote}>{selected ? "Selected" : d.note}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Weekly availability ranges for one weekday (Doctor p.1 "Mon 09:00 – 13:00 · 15:00 – 18:30 · + Range").
 * ranges: [{ from, to }]
 */
export function AvailabilityRangeRow({ day, ranges, onChange }) {
  const update = (i, key) => (e) => onChange?.(ranges.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)));
  return (
    <div className={styles.rangeRow}>
      <span className={styles.rangeDay}>{day}</span>
      {ranges.map((r, i) => (
        <span key={i} className={styles.range}>
          <input type="time" value={r.from} onChange={update(i, "from")} aria-label={`${day} range ${i + 1} from`} />
          <span aria-hidden="true">–</span>
          <input type="time" value={r.to} onChange={update(i, "to")} aria-label={`${day} range ${i + 1} to`} />
        </span>
      ))}
      <button type="button" className={styles.addRange} onClick={() => onChange?.([...ranges, { from: "", to: "" }])}>
        + Range
      </button>
    </div>
  );
}
