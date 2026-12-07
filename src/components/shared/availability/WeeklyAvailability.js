"use client";

import styles from "./availability.module.css";

export const WEEKDAYS = [
  { n: 1, short: "Mon", long: "Monday" },
  { n: 2, short: "Tue", long: "Tuesday" },
  { n: 3, short: "Wed", long: "Wednesday" },
  { n: 4, short: "Thu", long: "Thursday" },
  { n: 5, short: "Fri", long: "Friday" },
  { n: 6, short: "Sat", long: "Saturday" },
  { n: 7, short: "Sun", long: "Sunday" },
];

const toMin = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
/** "09:00" → "09", "09:30" → "09:30" (compact, as in Doctor p.34 "09-13 · 15-18:30") */
const compact = (t) => (t.endsWith(":00") ? t.slice(0, 2) : t);
export const rangesLabel = (ranges = []) => (ranges.length ? ranges.map((r) => `${compact(r.start)}–${compact(r.end)}`).join(" · ") : "Off");
export const hoursLabel = (minutes) => `${Math.round((minutes / 60) * 10) / 10} h / week`;

/**
 * Hour grid (Admin p.50 "Weekly availability"): one row per weekday, one cell per hour,
 * filled when the doctor is available for at least half of that hour.
 */
export function WeeklyGrid({ weekly = [], fromHour = 8, toHour = 22, label = "Weekly availability" }) {
  const hours = Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i);
  const day = (n) => weekly.find((d) => d.weekday === n)?.ranges ?? [];
  const covered = (ranges, h) => ranges.reduce((sum, r) => sum + Math.max(0, Math.min(toMin(r.end), (h + 1) * 60) - Math.max(toMin(r.start), h * 60)), 0) >= 30;
  return (
    <div className={styles.gridWrap}>
      <table className={styles.grid} aria-label={label}>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Day</span></th>
            {hours.map((h) => (
              <th key={h} scope="col" className="tabular">{String(h).padStart(2, "0")}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WEEKDAYS.map((d) => {
            const ranges = day(d.n);
            return (
              <tr key={d.n}>
                <th scope="row" title={rangesLabel(ranges)}>{d.short}</th>
                {hours.map((h) => (
                  <td key={h}>
                    <span className={covered(ranges, h) ? styles.on : styles.off} aria-hidden="true" />
                  </td>
                ))}
                <td className="sr-only">{rangesLabel(ranges)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Day chips (Doctor p.34 "Availability summary"). */
export function AvailabilitySummary({ weekly = [] }) {
  return (
    <ul className={styles.summary}>
      {WEEKDAYS.map((d) => {
        const ranges = weekly.find((w) => w.weekday === d.n)?.ranges ?? [];
        return (
          <li key={d.n} className={ranges.length ? styles.dayOn : styles.dayOff}>
            <strong>{d.short}</strong>
            <span className="tabular">{rangesLabel(ranges)}</span>
          </li>
        );
      })}
    </ul>
  );
}
