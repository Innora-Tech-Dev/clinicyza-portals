"use client";

import { useState } from "react";
import { Tooltip } from "antd";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import { setPresence } from "@/services/doctor";
import styles from "./availability.module.css";

const OPTIONS = [
  { value: "available", label: "Available", status: "Available for consultations" },
  { value: "away", label: "Away", status: "Away — not taking new patients" },
  { value: "in_session", label: "In session", status: "In a consultation" },
];

const storageKey = (userId) => `cz:doctor-availability:${userId}`;

/**
 * Availability status card at the top of the doctor sidebar (Doctor p.2).
 * Saved to the doctor's profile (admins see it in Doctors › online status) and cached on this device.
 */
export default function AvailabilityCard() {
  const { user, collapsed, menuOpen } = usePortal();
  const [chosen, setChosen] = useState(null);
  const saved = user ? localStorage.getItem(storageKey(user.id)) : null;
  const value = chosen ?? (OPTIONS.some((o) => o.value === saved) ? saved : "available");
  const rail = collapsed && !menuOpen;
  const current = OPTIONS.find((o) => o.value === value);

  const choose = (next) => {
    setChosen(next);
    if (user) localStorage.setItem(storageKey(user.id), next);
    setPresence(next).catch(() => {}); // best effort — the card still works offline
  };

  if (rail) {
    return (
      <Tooltip title={current.status} placement="right">
        <span className={`${styles.railDot} ${styles[value]}`} role="status" aria-label={current.status} />
      </Tooltip>
    );
  }

  return (
    <div className={styles.card}>
      <p className={styles.status} role="status">
        <span className={`${styles.dot} ${styles[value]}`} aria-hidden="true" />
        {current.status}
      </p>
      <div className={styles.segmented} role="radiogroup" aria-label="Availability">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={`${styles.option} ${value === o.value ? styles.optionActive : ""}`}
            onClick={() => choose(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className={styles.next}>Next: no consultations booked</p>
    </div>
  );
}
