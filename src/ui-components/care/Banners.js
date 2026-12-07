"use client";

import { useState } from "react";
import { EMERGENCY } from "@/constants/constants";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import { formatCountdown, useCountdown } from "./useCountdown";
import styles from "./care.module.css";

/** Red emergency banner (Patient p.2) — shown for urgent-symptom keywords and on help pages. */
export function EmergencyBanner({ onBookUrgent }) {
  return (
    <div className={styles.emergency} role="alert">
      <p className={styles.emergencyTitle}>
        <Icon name="alert" size={20} strokeWidth={2} />
        If this is a medical emergency, call {EMERGENCY.number} now.
      </p>
      <p className={styles.emergencyText}>Chest pain, trouble breathing or heavy bleeding need emergency care — not an online visit.</p>
      <div className={styles.emergencyActions}>
        <a href={`tel:${EMERGENCY.number}`} className={styles.call112}>
          <Icon name="phone" size={16} />
          Call {EMERGENCY.number}
        </a>
        {onBookUrgent && (
          <button type="button" className={styles.urgentBtn} onClick={onBookUrgent}>
            Book urgent visit
          </button>
        )}
      </div>
    </div>
  );
}

/** Navy "Your consultation with Dr. Bellini starts in 08:15 · Join call" bar across the patient portal (Patient p.9). */
export function JoinNowBar({ doctor, detail, startsAt, onJoin }) {
  const left = useCountdown(startsAt);
  return (
    <div className={styles.joinBar} role="status">
      <Avatar name={doctor} size="sm" />
      <p>
        <strong>
          Your consultation with {doctor.replace(/^Dr\.?\s+\S+\s+/, "Dr. ")} {left ? `starts in ${formatCountdown(left)}` : "is starting"}
        </strong>
        {detail && <span> · {detail}</span>}
      </p>
      <button type="button" className={styles.joinBarBtn} onClick={onJoin}>
        <Icon name="video" size={18} />
        Join call
      </button>
    </div>
  );
}

/** Amber maintenance banner (Patient p.9) — driven by System settings › maintenance mode. */
export function MaintenanceBanner({ message = "Planned maintenance in progress. Some features may be briefly unavailable." }) {
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <div className={styles.maintenance} role="status">
      <Icon name="wrench" size={18} />
      <p>
        <strong>Planned maintenance</strong> {message}
      </p>
      <button type="button" onClick={() => setClosed(true)} aria-label="Dismiss">
        <Icon name="x" size={18} />
      </button>
    </div>
  );
}

/** "You've been logged out to keep your data safe" (Patient p.9). */
export function SessionExpired({ onLogin }) {
  return (
    <div className={styles.expired}>
      <span className={styles.expiredIcon}>
        <Icon name="clock" size={36} />
      </span>
      <h2>You’ve been logged out to keep your data safe</h2>
      <p>We sign you out after 30 minutes without activity. Anything you’d already saved is still there.</p>
      <button type="button" className={styles.expiredBtn} onClick={onLogin}>
        Log in again
      </button>
    </div>
  );
}
