"use client";

import { useEffect, useState } from "react";
import { App, Input, Modal } from "antd";
import { cancelAppointment, cancelPreview } from "@/services/appointments";
import { euro, whenWithZone, viewerZone } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import styles from "./appointments.module.css";

const PATIENT_REASONS = ["I feel better", "I can't make this time", "I booked by mistake", "I found care elsewhere", "Other"];

/**
 * Cancel · destructive confirm (Patient p.17; Admin p.12 "Cancel / refund"). Shows what the refund rules
 * (spec §3.3) will do before confirming. Staff must give a reason — the patient sees it.
 */
export default function CancelModal({ role, appointment, open, onClose, onDone, onReschedule }) {
  const { message } = App.useApp();
  const [preview, setPreview] = useState({ id: null, data: null, error: null });
  const [reason, setReason] = useState(role === "patient" ? PATIENT_REASONS[0] : "");
  const [busy, setBusy] = useState(false);
  const id = open ? appointment?.id : null;

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    cancelPreview(role, id)
      .then((data) => !cancelled && setPreview({ id, data, error: null }))
      .catch((e) => !cancelled && setPreview({ id, data: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id, role]);

  const p = preview.id === id ? preview.data : null;
  const timezone = role === "patient" ? appointment?.timezone ?? viewerZone() : viewerZone();
  const confirm = async () => {
    setBusy(true);
    try {
      const updated = await cancelAppointment(role, appointment.id, reason.trim() || undefined);
      message.success("Appointment cancelled");
      onDone(updated);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  const refundLine = p && p.refundAmount > 0 ? (p.charged ? `${euro(p.refundAmount)} goes back to the original payment method.` : `Nothing was charged, so there's no money to return (${euro(p.refundAmount)} under the policy).`) : null;

  return (
    <Modal open={open} onCancel={onClose} footer={null} centered destroyOnHidden width={460} title={role === "patient" ? "Cancel your consultation?" : "Cancel this appointment?"}>
      {appointment && (
        <div className={styles.modalBody}>
          <p>
            <strong>{appointment.doctor?.name}</strong> · {whenWithZone(appointment.startsAt, timezone)}
            {role !== "patient" && appointment.patient ? ` · ${appointment.patient.name}` : ""}
          </p>
          <div className={`${styles.policy} ${p && p.rule !== "late" ? styles.policyOk : styles.policyWarn}`} role="status">
            <Icon name={p && p.rule !== "late" ? "check" : "alert"} size={18} />
            <span>
              {p ? p.message : "Checking the cancellation policy…"} {refundLine}
            </span>
          </div>
          {preview.error && <p className={styles.error}>{preview.error}</p>}
          {role === "patient" ? (
            <SelectField id="cancel-reason" label="Reason (helps us improve)" value={reason} onChange={setReason} options={PATIENT_REASONS.map((r) => ({ value: r, label: r }))} />
          ) : (
            <div>
              <label className={styles.label} htmlFor="cancel-reason">
                Reason — the patient will see this
              </label>
              <Input.TextArea id="cancel-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Doctor unwell — we'll help you rebook" />
            </div>
          )}
          <div className={styles.modalActions}>
            <Button block variant="destructive" loading={busy} disabled={role !== "patient" && !reason.trim()} onClick={confirm}>
              {role === "patient" ? "Yes, cancel consultation" : "Cancel appointment"}
            </Button>
            <Button block variant="secondary" onClick={onClose}>
              Keep the appointment
            </Button>
            {role === "patient" && p?.canReschedule && onReschedule && (
              <button type="button" className={styles.linkButton} onClick={onReschedule}>
                Reschedule instead
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
