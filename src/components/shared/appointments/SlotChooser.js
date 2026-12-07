"use client";

import { useEffect, useState } from "react";
import { freeSlots } from "@/services/appointments";
import Button from "@/ui-components/buttons/Button";
import TimeSlotPicker from "@/ui-components/care/TimeSlotPicker";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import { addDays, wallParts } from "@/lib/timezone";
import styles from "./appointments.module.css";

const label = (date, opts) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

/**
 * Free times for one service (and doctor) from the shared slot generator — used by Reschedule and
 * "Create appointment". `value` = { start, doctorId }. Times shown in `timezone`.
 */
export default function SlotChooser({ service, country, doctor, timezone, value, onChange, exclude }) {
  const [from, setFrom] = useState(null);
  const [day, setDay] = useState(null);
  const key = service && country ? JSON.stringify([service, country, doctor, timezone, from]) : null;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    freeSlots({ service, country, timezone, from: from ?? undefined, doctor: doctor ?? undefined, days: 7 })
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e) => !cancelled && setResult({ key, data: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!key) return <p className={styles.muted}>Choose the service and doctor first.</p>;
  const current = result.key === key ? result : null;
  if (!current) return <SkeletonLines lines={3} />;
  if (current.error) return <p className={styles.error}>{current.error}</p>;

  const data = current.data;
  const active = data.days.find((d) => d.date === day) ?? data.days.find((d) => d.count > 0) ?? data.days[0];
  const slots = (active?.slots ?? []).filter((s) => s.start !== exclude);
  const today = wallParts(new Date(), timezone).date;

  return (
    <div className={styles.slotChooser}>
      <div className={styles.weekNav}>
        <span className={styles.muted}>{label(data.days[0].date, { day: "numeric", month: "short" })} – {label(data.days.at(-1).date, { day: "numeric", month: "short" })}</span>
        <span>
          <Button size="sm" variant="ghost" iconLeft="left" disabled={!from} onClick={() => { const earlier = addDays(from, -7); setFrom(earlier <= today ? null : earlier); setDay(null); }}>
            Earlier
          </Button>
          <Button size="sm" variant="ghost" icon="right" onClick={() => { setFrom(addDays(data.days.at(-1).date, 1)); setDay(null); }}>
            Later
          </Button>
        </span>
      </div>
      <TimeSlotPicker
        days={data.days.map((d) => ({ key: d.date, weekday: label(d.date, { weekday: "short" }), day: label(d.date, { day: "numeric" }), disabled: !d.count }))}
        day={active?.date}
        onDay={setDay}
        slots={slots.map((s) => ({ time: s.time }))}
        value={slots.find((s) => s.start === value?.start)?.time}
        onChange={(time) => {
          const s = slots.find((x) => x.time === time);
          onChange({ start: s.start, doctorId: doctor ?? s.doctors[0], date: active.date, time });
        }}
        timezoneLabel={timezone.replace("_", " ")}
      />
      {!slots.length && <p className={styles.muted}>{data.nextFreeDate ? `No free times this day. Next free day: ${label(data.nextFreeDate, { weekday: "long", day: "numeric", month: "long" })}.` : "No free times this week."}</p>}
    </div>
  );
}
