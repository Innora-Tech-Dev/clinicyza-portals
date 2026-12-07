import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Icon from "@/ui-components/icons/Icon";
import styles from "./care.module.css";

/** Refill states (Patient p.2) — always icon + word. */
export const REFILL_STATES = {
  due: { tone: "warning", icon: "clock" },
  approved: { tone: "success", icon: "check", label: "Refill approved" },
  reviewing: { tone: "info", icon: "info", label: "Doctor reviewing" },
  needs_consult: { tone: "neutral", icon: "lock", label: "Needs a consultation" },
  ok: { tone: "success", icon: "check" },
};

/** Active medication with refill status and "Request repeat" (Patient p.2, p.5). */
export default function MedicationCard({ med, onRequestRepeat }) {
  const state = REFILL_STATES[med.refill] ?? REFILL_STATES.ok;
  return (
    <article className={`${styles.card} ${styles.medCard}`}>
      <div className={styles.medHead}>
        <span className={`${styles.docIcon} ${styles.tint_lavender}`}>
          <Icon name="pill" size={20} />
        </span>
        <span className={styles.docText}>
          <strong>{med.name}</strong>
          <small>{med.instructions}</small>
        </span>
      </div>
      <div className={styles.medFoot}>
        <StatusBadge tone={state.tone} icon={state.icon}>
          {med.refillLabel ?? state.label}
        </StatusBadge>
        {onRequestRepeat && med.refill !== "needs_consult" && (
          <Button size="sm" variant="soft" onClick={onRequestRepeat}>
            Request repeat
          </Button>
        )}
      </div>
    </article>
  );
}
