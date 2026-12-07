"use client";

import { Checkbox } from "antd";
import Icon from "@/ui-components/icons/Icon";
import styles from "./clinical.module.css";

/** Allergy banner (Doctor p.1): amber when allergies exist, green "No known allergies recorded" otherwise. */
export function AllergyAlert({ allergies = [], detail }) {
  if (!allergies.length) {
    return (
      <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
        <Icon name="check" size={18} strokeWidth={2.2} />
        <p className={styles.alertTitle}>No known allergies recorded</p>
      </div>
    );
  }
  return (
    <div className={`${styles.alert} ${styles.alertWarning}`} role="alert">
      <Icon name="alert" size={20} strokeWidth={2} />
      <div>
        <p className={styles.alertTitle}>Known allergies: {allergies.join(", ")}</p>
        {detail && <p className={styles.alertText}>{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Contraindication (Doctor p.1, spec §3.6): blocks sending until the doctor acknowledges AND gives a reason.
 * value: { acknowledged, reason } · onChange(value) · isResolved(value) tells the parent it may send.
 */
export function ContraindicationAlert({ title, value = { acknowledged: false, reason: "" }, onChange }) {
  return (
    <div className={`${styles.alert} ${styles.alertDanger} ${styles.alertStack}`} role="alert">
      <p className={styles.alertTitle}>
        <Icon name="ban" size={18} strokeWidth={2.2} />
        Contraindicated — {title}
      </p>
      <Checkbox checked={value.acknowledged} onChange={(e) => onChange?.({ ...value, acknowledged: e.target.checked })}>
        I acknowledge the risk and have a clinical reason to proceed
      </Checkbox>
      <label className="sr-only" htmlFor="cz-override-reason">
        Reason (required before sending)
      </label>
      <input
        id="cz-override-reason"
        className={styles.reasonInput}
        placeholder="Reason (required before sending)"
        value={value.reason}
        onChange={(e) => onChange?.({ ...value, reason: e.target.value })}
      />
    </div>
  );
}

export const isResolved = (value) => Boolean(value?.acknowledged && value.reason?.trim().length >= 5);

/** Interaction warning (amber, non-blocking): "Interaction with current medication: Warfarin — monitor INR". */
export function InteractionWarning({ children }) {
  return (
    <div className={`${styles.alert} ${styles.alertWarning}`} role="status">
      <Icon name="alert" size={18} strokeWidth={2} />
      <p className={styles.alertTitle}>{children}</p>
    </div>
  );
}
