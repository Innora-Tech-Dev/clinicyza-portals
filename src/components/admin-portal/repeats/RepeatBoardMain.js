"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { doctorOptions } from "@/services/admin";
import { adminRepeats, assignRepeat } from "@/services/clinical";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SelectField from "@/ui-components/inputs/SelectField";
import styles from "./repeats.module.css";

const COLUMNS = [
  ["submitted", "Submitted"],
  ["reviewing", "Doctor reviewing"],
  ["approved", "Approved"],
  ["sent_to_pharmacy", "Sent to pharmacy"],
  ["declined", "Declined"],
];

/** Admin › Repeat prescriptions: board (p.27) or dashboard (p.54). */
export default function RepeatBoardMain({ view = "board" }) {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const load = useCallback(() => adminRepeats().then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    doctorOptions().then(setDoctors).catch(() => {});
    return () => clearTimeout(t);
  }, [load]);
  const assign = async (id, doctor) => {
    try {
      await assignRepeat(id, doctor);
      message.success("Doctor assigned");
      load();
    } catch (e) {
      message.error(e.message);
    }
  };
  const s = data?.stats;
  return (
    <>
      <PageHeader title={view === "board" ? "Repeat prescriptions" : "Repeat prescriptions · dashboard"} description="Last 90 days. Requests without an active original prescriber need a doctor assigned." />
      <div className={styles.kpis}>
        <KpiCard label="Open requests" value={s?.open ?? "–"} loading={!s} />
        <KpiCard label="Unassigned" value={s?.unassigned ?? "–"} loading={!s} highlight={s?.unassigned ? "warning" : undefined} />
        <KpiCard label="Approval rate" value={s?.approvalRate != null ? `${s.approvalRate}%` : "–"} loading={!s} />
        <KpiCard label="Avg time to decision" value={s?.avgHours != null ? `${s.avgHours} h` : "–"} loading={!s} />
      </div>
      {error ? (
        <ErrorState title="Couldn't load requests" description={error} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <div className={styles.board}>
          {COLUMNS.map(([key, label]) => {
            const list = data.items.filter((r) => r.status === key);
            return (
              <section key={key} className={styles.column} aria-label={label}>
                <h2>
                  {label} <span>{list.length}</span>
                </h2>
                {list.map((r) => (
                  <article key={r.id} className={styles.card}>
                    <strong>{r.patient?.name}</strong>
                    <small>
                      {r.number} · {dayOnly(r.createdAt)}
                    </small>
                    <span>{r.items.map((i) => i.name).join(" · ")}</span>
                    {["submitted", "reviewing"].includes(key) ? (
                      <SelectField id={`assign-${r.id}`} aria-label="Assign doctor" placeholder="Assign a doctor" value={r.doctorId ?? undefined} onChange={(v) => assign(r.id, v)} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
                    ) : (
                      <small>{r.doctor ?? "—"}</small>
                    )}
                  </article>
                ))}
                {!list.length && <p className={styles.empty}>None</p>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
