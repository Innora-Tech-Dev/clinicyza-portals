"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { STATUS_BADGE, timeOnly } from "@/lib/appointments";
import { addDays, wallParts, zonedToUtc } from "@/lib/timezone";
import { scheduleSummary } from "@/services/clinical";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Icon from "@/ui-components/icons/Icon";
import styles from "./dashboard.module.css";

const dow = (date) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon = 0
const mondayOf = (date) => addDays(date, -dow(date));
const label = (date, opts) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
const ACTIVE = ["CONFIRMED", "IN_SESSION", "COMPLETED"];

/** Schedule (Doctor p.7): 2-week navigator, month calendar with booked dots, and the chosen day's timeline. */
export default function ScheduleCard({ timezone: tz }) {
  const today = useMemo(() => wallParts(new Date(), tz).date, [tz]);
  const [stripStart, setStripStart] = useState(() => mondayOf(today));
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [strip, setStrip] = useState({ key: null, items: [] });
  const [grid, setGrid] = useState({ key: null, items: [] });
  const gridStart = mondayOf(`${month}-01`);

  useEffect(() => {
    const key = stripStart;
    scheduleSummary(zonedToUtc(stripStart, "00:00", tz).toISOString(), zonedToUtc(addDays(stripStart, 14), "00:00", tz).toISOString())
      .then((items) => setStrip({ key, items }))
      .catch(() => {});
  }, [stripStart, tz]);
  useEffect(() => {
    const key = gridStart;
    scheduleSummary(zonedToUtc(gridStart, "00:00", tz).toISOString(), zonedToUtc(addDays(gridStart, 42), "00:00", tz).toISOString())
      .then((items) => setGrid({ key, items }))
      .catch(() => {});
  }, [gridStart, tz]);

  const all = [...strip.items, ...grid.items.filter((g) => !strip.items.some((s) => s.id === g.id))];
  const dateOf = (a) => wallParts(new Date(a.startsAt), tz).date;
  const on = (d) => all.filter((a) => dateOf(a) === d && ACTIVE.includes(a.status));
  const dayItems = all.filter((a) => dateOf(a) === day).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  const stripDays = Array.from({ length: 14 }, (_, i) => addDays(stripStart, i));
  const gridDays = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const pick = (d) => {
    setDay(d);
    if (d.slice(0, 7) !== month) setMonth(d.slice(0, 7));
    if (d < stripStart || d >= addDays(stripStart, 14)) setStripStart(mondayOf(d));
  };
  const shiftMonth = (n) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const completed = dayItems.filter((a) => a.status === "COMPLETED").length;

  return (
    <section className={styles.card} aria-labelledby="schedule">
      <div className={styles.cardHead}>
        <h2 id="schedule" className={styles.cardTitle}>
          Schedule
        </h2>
        <span className={styles.navBtns}>
          <button type="button" onClick={() => setStripStart(addDays(stripStart, -14))} aria-label="Previous two weeks">
            <Icon name="left" size={16} />
          </button>
          <span className="tabular">
            {label(stripStart, { day: "numeric", month: "short" })} – {label(addDays(stripStart, 13), { day: "numeric", month: "short" })}
          </span>
          <button type="button" onClick={() => setStripStart(addDays(stripStart, 14))} aria-label="Next two weeks">
            <Icon name="right" size={16} />
          </button>
        </span>
      </div>
      <div className={styles.strip} role="listbox" aria-label="Choose a day">
        {stripDays.map((d) => {
          const n = on(d).length;
          return (
            <button key={d} type="button" role="option" aria-selected={d === day} className={`${styles.stripDay} ${d === day ? styles.stripOn : ""}`} onClick={() => pick(d)}>
              <small>{d === today ? "Today" : label(d, { weekday: "short" })}</small>
              <strong>{label(d, { day: "numeric" })}</strong>
              <small>{n ? `${n} booked` : "Clear"}</small>
            </button>
          );
        })}
      </div>
      <div className={styles.calRow}>
        <div className={styles.month}>
          <div className={styles.monthHead}>
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <Icon name="left" size={14} />
            </button>
            <strong>{label(`${month}-01`, { month: "long", year: "numeric" })}</strong>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month">
              <Icon name="right" size={14} />
            </button>
          </div>
          <div className={styles.monthGrid}>
            {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
              <span key={`${w}${i}`} className={styles.wd}>
                {w}
              </span>
            ))}
            {gridDays.map((d) => (
              <button key={d} type="button" className={`${styles.md} ${d.slice(0, 7) !== month ? styles.mdOut : ""} ${d === day ? styles.mdOn : ""} ${d === today ? styles.mdToday : ""}`} onClick={() => pick(d)} aria-label={`${label(d, { day: "numeric", month: "long" })}, ${on(d).length} booked`}>
                {Number(d.slice(8))}
                {on(d).length > 0 && <span className={styles.dot} />}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.dayline}>
          <div className={styles.daylineHead}>
            <strong>{label(day, { weekday: "long", day: "numeric", month: "short" })}</strong>
            <small className={styles.muted}>
              {on(day).length} booked · {completed} completed
            </small>
          </div>
          {dayItems.length ? (
            <ul className={styles.timeline}>
              {dayItems.map((a) => (
                <li key={a.id}>
                  <Link href={`/doctor/consultations/${a.id}`} className={`${styles.slot} ${a.status === "COMPLETED" ? styles.slotDone : ""} ${a.status.startsWith("CANCELLED") || a.status.startsWith("NO_SHOW") ? styles.slotOff : ""}`}>
                    <span className="tabular">{timeOnly(a.startsAt, tz)}</span>
                    <span>
                      {a.patient} · {a.mode === "video" ? "Online" : "In person"} · {a.service}
                    </span>
                    <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">
                      {STATUS_BADGE[a.status]?.label}
                    </StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Nothing booked this day.</p>
          )}
        </div>
      </div>
    </section>
  );
}
