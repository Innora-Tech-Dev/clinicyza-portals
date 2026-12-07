"use client";

import { useState } from "react";
import { App, Modal } from "antd";
import { rescheduleAppointment } from "@/services/appointments";
import { viewerZone, whenWithZone } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import SlotChooser from "./SlotChooser";
import styles from "./appointments.module.css";

/** Reschedule · slot picker (Patient p.17). Patients: free once, ≥ 24 h before; staff any time. */
export default function RescheduleModal({ role, appointment, open, onClose, onDone }) {
  const { message } = App.useApp();
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const timezone = role === "patient" ? appointment?.timezone ?? viewerZone() : viewerZone();

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await rescheduleAppointment(role, appointment.id, choice.start);
      message.success(`Moved to ${whenWithZone(updated.startsAt, timezone)}`);
      setChoice(null);
      onDone(updated);
    } catch (e) {
      setError(e.code === "SLOT_TAKEN" ? "Someone just booked that time. Please choose another." : e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} centered destroyOnHidden width={560} title="Pick a new time">
      {appointment && (
        <div className={styles.modalBody}>
          <p className={styles.muted}>
            Currently {whenWithZone(appointment.startsAt, timezone)} with {appointment.doctor?.name}.
            {role === "patient" ? ` Rescheduling is free once, up to ${appointment.policy?.freeCancellationHours ?? 24} h before.` : " The patient is emailed the new time."}
          </p>
          <SlotChooser service={appointment.service.id} country={appointment.country} doctor={appointment.doctor?.id} timezone={timezone} value={choice} onChange={setChoice} exclude={appointment.startsAt} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.modalActions}>
            <Button block disabled={!choice} loading={busy} onClick={save}>
              {choice ? `Move to ${whenWithZone(choice.start, timezone)}` : "Choose a time"}
            </Button>
            <Button block variant="secondary" onClick={onClose}>
              Keep current time
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
