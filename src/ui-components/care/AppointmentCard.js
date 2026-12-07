"use client";

import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import { formatCountdown, useCountdown } from "./useCountdown";
import styles from "./care.module.css";

/**
 * Patient appointment card (Patient p.2): upcoming (with countdown), past or cancelled.
 * appt: { doctor, specialty, mode, when, startsAt (ISO), joinOpensAt (ISO), status, refunded? }
 * Every account is one person, so there's no "Booked for" chip (spec §0).
 */
export default function AppointmentCard({ appt, onJoin, onReschedule }) {
  const variant = appt.status === "cancelled" ? "cancelled" : appt.status === "completed" ? "past" : "upcoming";
  const left = useCountdown(variant === "upcoming" ? appt.startsAt : null);
  const joinLeft = useCountdown(variant === "upcoming" ? appt.joinOpensAt : null);
  const joinOpen = joinLeft === 0;

  return (
    <article className={`${styles.card} ${styles[`appt_${variant}`]}`}>
      <div className={styles.apptHead}>
        <Avatar name={appt.doctor} size="lg" />
        <span className={styles.apptWho}>
          <strong className={variant === "cancelled" ? styles.strike : undefined}>{appt.doctor}</strong>
          <small>
            {variant === "upcoming" ? `${appt.specialty} · ${appt.mode}` : `${appt.specialty} · ${appt.when}${appt.refunded ? ` · refunded ${appt.refunded}` : ""}`}
          </small>
        </span>
        <StatusBadge status={variant === "past" ? "completed" : variant} />
      </div>

      {variant === "upcoming" && (
        <>
          <div className={styles.apptWhen}>
            <strong className="tabular">{appt.when}</strong>
            {left != null && <small>Starts in {formatCountdown(left)}</small>}
          </div>
          <div className={styles.apptActions}>
            <Button block iconLeft="video" disabled={!joinOpen} onClick={onJoin}>
              {joinOpen ? "Join call" : `Join call · opens ${appt.joinOpensLabel ?? "10 min before"}`}
            </Button>
            <Button variant="secondary" onClick={onReschedule}>
              Reschedule
            </Button>
          </div>
        </>
      )}
    </article>
  );
}
