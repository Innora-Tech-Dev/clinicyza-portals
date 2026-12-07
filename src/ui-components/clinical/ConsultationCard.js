import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import styles from "./clinical.module.css";

/**
 * Doctor appointment card (Doctor p.1): compact row or expanded card with reason, tags and actions.
 * appt: { time, patient, age, sex, mode, id, window, patientLocal, reason, tags[], paid, status }
 */
export default function ConsultationCard({ appt, expanded = false, onOpen, onJoin, onMessage }) {
  if (!expanded) {
    return (
      <div className={styles.apptCompact}>
        <span className={`${styles.apptTime} tabular`}>{appt.time}</span>
        <Avatar name={appt.patient} size="sm" />
        <span className={styles.apptWho}>
          <strong>{appt.patient}</strong>
          <small>{appt.mode}</small>
        </span>
        {appt.status && <StatusBadge status={appt.status} size="sm" />}
      </div>
    );
  }
  return (
    <div className={styles.apptExpanded}>
      <div className={styles.apptTop}>
        <Avatar name={appt.patient} />
        <span className={styles.apptWho}>
          <strong>
            {appt.patient} · {appt.age} {appt.sex}
          </strong>
          <small className="tabular">{[appt.id, appt.window, appt.patientLocal].filter(Boolean).join(" · ")}</small>
        </span>
        {appt.paid && <StatusBadge tone="success" icon="check">Paid {appt.paid}</StatusBadge>}
      </div>
      {appt.reason && <p className={styles.apptReason}>{appt.reason}</p>}
      {appt.tags?.length > 0 && (
        <div className={styles.tagRow}>
          {appt.tags.map((t) => (
            <span key={t} className={styles.tag}>{t}</span>
          ))}
        </div>
      )}
      <div className={styles.apptActions}>
        <Button size="sm" onClick={onOpen}>Open consultation</Button>
        <Button size="sm" variant="secondary" onClick={onJoin}>Join call</Button>
        <Button size="sm" variant="secondary" onClick={onMessage}>Message</Button>
      </div>
    </div>
  );
}
