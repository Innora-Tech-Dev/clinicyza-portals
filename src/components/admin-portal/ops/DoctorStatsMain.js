"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { adminDoctorStats } from "@/services/clinical";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import Segmented from "@/ui-components/inputs/Segmented";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./ops.module.css";

/** Consultation stats (Admin p.52) or prescription stats (Admin p.53), per doctor. */
export default function DoctorStatsMain({ kind = "consultations" }) {
  const [days, setDays] = useState(30);
  const [items, setItems] = useState(null);
  useEffect(() => {
    adminDoctorStats(days).then(setItems).catch(() => setItems([]));
  }, [days]);
  const cols =
    kind === "consultations"
      ? [
          ["Consultations", (d) => d.consultations.total],
          ["Completed", (d) => d.consultations.completed],
          ["Upcoming", (d) => d.consultations.upcoming],
          ["Cancelled", (d) => d.consultations.cancelled],
          ["Patient no-show", (d) => d.consultations.noShowPatient],
          ["Doctor no-show", (d) => d.consultations.noShowDoctor],
          ["Avg length", (d) => (d.consultations.avgMinutes != null ? `${d.consultations.avgMinutes} min` : "—")],
          ["Rating", (d) => d.consultations.rating ?? "—"],
        ]
      : [
          ["Prescriptions", (d) => d.prescriptions.issued],
          ["Controlled", (d) => d.prescriptions.controlled],
          ["Safety overrides", (d) => d.prescriptions.overrides],
          ["Voided", (d) => d.prescriptions.voided],
          ["Other documents", (d) => d.prescriptions.otherDocuments],
        ];
  return (
    <>
      <PageHeader title={kind === "consultations" ? "Consultation stats" : "Prescription stats"} description="Per doctor, for the chosen period." actions={<Segmented value={days} onChange={setDays} options={[{ value: 7, label: "7D" }, { value: 30, label: "30D" }, { value: 90, label: "90D" }, { value: 365, label: "12M" }]} />} />
      {!items ? <SkeletonLines lines={6} /> : <DataTable columns={[{ title: "Doctor", key: "n", render: (_, d) => <span><strong>{d.name}</strong>{!d.active && <small className={styles.muted}> · suspended</small>}</span> }, ...cols.map(([title, fn]) => ({ title, key: title, render: (_, d) => fn(d) }))]} data={items} empty={{ icon: "stetho", title: "No doctors" }} />}
    </>
  );
}
