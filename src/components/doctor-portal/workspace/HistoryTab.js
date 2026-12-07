import Link from "next/link";
import { OUTCOME_LABEL, STATUS_BADGE, dayOnly } from "@/lib/appointments";
import { diagnosisLabel } from "@/lib/documents";
import EmptyState from "@/ui-components/feedback/EmptyState";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import styles from "./workspace.module.css";

/** History tab: the patient's other appointments with this doctor, newest first. */
export default function HistoryTab({ ws }) {
  if (!ws.history.length) return <EmptyState icon="history" title="No other visits yet" description="Earlier and later consultations with this patient appear here." />;
  return (
    <ol className={styles.history}>
      {ws.history.map((h) => (
        <li key={h.id} className={styles.card}>
          <div className={styles.cardHead}>
            <strong>
              {dayOnly(h.startsAt)} · {h.service}
            </strong>
            <span className={styles.headTools}>
              <StatusBadge status={STATUS_BADGE[h.status]?.status} size="sm">
                {h.outcome ? OUTCOME_LABEL[h.outcome] : STATUS_BADGE[h.status]?.label}
              </StatusBadge>
              <Link href={`/doctor/consultations/${h.id}`} className={styles.link}>
                Open {h.number}
              </Link>
            </span>
          </div>
          {h.reason && <p className={styles.muted}>Reason: {h.reason}</p>}
          {h.diagnoses.length > 0 && <p>Diagnosis: {h.diagnoses.map(diagnosisLabel).join("; ")}</p>}
          {h.plan && <p className={styles.muted}>Plan: {h.plan}</p>}
          {h.documents.length > 0 && <p className={styles.muted}>Documents: {h.documents.map((d) => `${d.typeLabel} ${d.number}${d.status === "void" ? " (void)" : ""}`).join(" · ")}</p>}
        </li>
      ))}
    </ol>
  );
}
