"use client";

import { useState } from "react";
import { App, Dropdown, Modal, Radio } from "antd";
import { setAppointmentStatus } from "@/services/appointments";
import { OUTCOME_LABEL } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import styles from "./appointments.module.css";

/**
 * Status changes for doctors and admins (Doctor p.15 inline status, p.18 queue; Admin p.12).
 * Completing asks for the outcome (spec §3.2) and creates the doctor's earning on the server.
 * `onCancel` / `onReschedule` open the shared modals in the parent.
 */
export default function StatusActions({ role, appt, onChanged, onCancel, onReschedule, size = "sm", label = "Actions" }) {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [outcome, setOutcome] = useState("resolved");

  const run = async (action, extra) => {
    setBusy(true);
    try {
      const updated = await setAppointmentStatus(role, appt.id, action, extra);
      message.success(action === "completed" ? "Consultation completed" : action === "in_session" ? "Consultation started" : "Status updated");
      setCompleting(false);
      onChanged?.(updated);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  const items = [];
  if (appt.status === "CONFIRMED" && role === "admin") items.push({ key: "in_session", label: "Mark in session (outside the video call)" });
  if (["CONFIRMED", "IN_SESSION"].includes(appt.status)) {
    items.push({ key: "completed", label: "Complete consultation…" });
    items.push({ key: "no_show_patient", label: "Patient didn't join" });
    if (role === "admin") items.push({ key: "no_show_doctor", label: "Doctor didn't join (full refund)" });
  }
  if (appt.status === "CONFIRMED" && onReschedule) items.push({ type: "divider" }, { key: "reschedule", label: "Reschedule…" });
  if (["CONFIRMED", "IN_SESSION"].includes(appt.status) && onCancel) items.push({ key: "cancel", label: role === "admin" ? "Cancel / refund…" : "Cancel (patient refunded)…", danger: true });
  if (!items.length) return null;

  const onClick = ({ key }) => {
    if (key === "completed") setCompleting(true);
    else if (key === "cancel") onCancel();
    else if (key === "reschedule") onReschedule();
    else run(key);
  };

  return (
    <>
      <Dropdown menu={{ items, onClick }} trigger={["click"]} placement="bottomRight">
        <Button size={size} variant="secondary" icon="down" loading={busy} onClick={(e) => e.stopPropagation()}>
          {label}
        </Button>
      </Dropdown>
      <Modal open={completing} onCancel={() => setCompleting(false)} title="Complete consultation" okText="Complete" onOk={() => run("completed", outcome)} confirmLoading={busy} centered destroyOnHidden width={420}>
        <div className={styles.modalBody}>
          <p className={styles.muted}>Choose the outcome. The patient sees it on their timeline; your earning is created now.</p>
          <Radio.Group value={outcome} onChange={(e) => setOutcome(e.target.value)} className={styles.outcomes}>
            {Object.entries(OUTCOME_LABEL).map(([value, text]) => (
              <Radio key={value} value={value}>
                {text}
              </Radio>
            ))}
          </Radio.Group>
        </div>
      </Modal>
    </>
  );
}
