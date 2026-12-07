"use client";

import { useCallback, useEffect, useState } from "react";
import { dayOnly } from "@/lib/appointments";
import { careList } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import EmptyState from "@/ui-components/feedback/EmptyState";
import { EnrolModal } from "./CareList";
import styles from "./care.module.css";

/** "Care programmes" tab on the doctor's patient profile: this patient's enrolments + enrol in any programme. */
export default function PatientCare({ patientId }) {
  const [items, setItems] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const load = useCallback(() => careList("doctor", { patient: patientId, status: "all" }).then((d) => setItems(d.items)).catch(() => setItems([])), [patientId]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  return (
    <div className={styles.page}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}><Button iconLeft="plus" size="sm" onClick={() => setEnrolling(true)}>Enrol in a programme</Button></div>
      {!items ? (
        <SkeletonLines lines={3} />
      ) : !items.length ? (
        <EmptyState icon="heart" title="Not enrolled in a care programme" description="Antenatal care, immunization, chronic disease or palliative care." />
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
          {items.map((e) => (
            <li key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: 12, border: "1px solid var(--color-hairline)", borderRadius: 12 }}>
              <span><strong>{e.programmeLabel}</strong><br /><small>Since {dayOnly(e.startedAt)}{e.doctor ? ` · ${e.doctor}` : ""}</small></span>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <StatusBadge tone={e.status === "active" ? "success" : "neutral"} icon={null} size="sm">{e.status}</StatusBadge>
                <Button size="xs" variant="secondary" href={`/doctor/care/${e.id}`}>Open</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {enrolling && <EnrolModal patientId={patientId} onClose={() => setEnrolling(false)} onDone={() => (setEnrolling(false), load())} />}
    </div>
  );
}
