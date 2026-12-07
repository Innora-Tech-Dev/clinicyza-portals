"use client";

import { useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import SelectField from "@/ui-components/inputs/SelectField";
import styles from "./ops.module.css";

const ZONES = ["Europe/Rome", "Europe/Madrid", "Europe/Paris", "Europe/Berlin", "Europe/Lisbon", "Europe/Dublin", "Europe/London", "UTC"];

/** Timezone check (Admin p.45): what time is a moment in each country — and is DST in effect. */
export default function TimezoneCheckMain() {
  const [zone, setZone] = useState("Europe/Rome");
  const [local, setLocal] = useState(() => new Date().toISOString().slice(0, 16));
  // Interpret `local` as wall time in `zone`
  const [d, t] = local.split("T");
  const guess = new Date(`${d}T${t}:00Z`);
  const offset = (z, at) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at).map((p) => [p.type, p.value]));
    return (Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute) - at.getTime()) / 60000;
  };
  const instant = new Date(guess.getTime() - offset(zone, guess) * 60000);
  const valid = !Number.isNaN(instant.getTime());
  return (
    <>
      <PageHeader title="Timezone check" description="Check the same moment across our countries — useful when a patient and doctor are in different zones or around daylight-saving changes." />
      <section className={styles.card}>
        <div className={styles.toolbar}>
          <input type="datetime-local" aria-label="Date and time" value={local} onChange={(e) => setLocal(e.target.value)} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
          <SelectField id="tz-zone" aria-label="In time zone" value={zone} onChange={setZone} options={ZONES.map((z) => ({ value: z, label: `in ${z}` }))} style={{ width: 220 }} />
        </div>
        {valid && (
          <div className={styles.tzGrid}>
            {ZONES.map((z) => {
              const off = offset(z, instant);
              const jan = offset(z, new Date(Date.UTC(instant.getUTCFullYear(), 0, 1)));
              return (
                <div key={z} className={styles.tz}>
                  <small className={styles.muted}>{z}</small>
                  <strong className="tabular">{instant.toLocaleString("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit", hour12: false })}</strong>
                  <small className={styles.muted}>
                    {instant.toLocaleDateString("en-GB", { timeZone: z, weekday: "short", day: "numeric", month: "short" })} · UTC{off >= 0 ? "+" : "−"}{Math.abs(off / 60)}
                    {off !== jan ? " · summer time" : ""}
                  </small>
                </div>
              );
            })}
          </div>
        )}
        <p className={styles.muted} style={{ marginTop: 16 }}>Appointments are stored in UTC and shown in each person&apos;s own zone; doctors&apos; availability is set in their profile zone.</p>
      </section>
    </>
  );
}
