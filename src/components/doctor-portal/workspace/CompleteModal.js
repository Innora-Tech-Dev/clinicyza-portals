"use client";

import { useState } from "react";
import { App, Modal } from "antd";
import { completeConsultation } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import Checkbox from "@/ui-components/inputs/Checkbox";
import Segmented from "@/ui-components/inputs/Segmented";
import Toggle from "@/ui-components/inputs/Toggle";
import { BUILDER_ORDER, PILL_LABEL } from "@/lib/documents";
import styles from "./workspace.module.css";

const OUTCOMES = [
  { value: "resolved", label: "Resolved" },
  { value: "follow_up", label: "Follow-up" },
  { value: "referred", label: "Referred" },
];

/** Complete consultation (Doctor p.13): documents being sent, outcome, send summary to patient. */
export default function CompleteModal({ open, ws, id, onClose, onDone }) {
  const { message } = App.useApp();
  const drafts = ws.documents.filter((d) => d.status === "draft" && d.type !== "summary");
  const sent = ws.documents.filter((d) => d.status !== "draft" && d.status !== "void" && d.type !== "summary");
  const [picked, setPicked] = useState(() => drafts.map((d) => d.id));
  const [outcome, setOutcome] = useState(ws.note?.followUp?.needed ? "follow_up" : "resolved");
  const [summary, setSummary] = useState(true);
  const [busy, setBusy] = useState(false);
  const started = ws.call?.admittedAt ?? ws.appointment.startsAt;
  const minutes = Math.max(1, Math.round((new Date(ws.call?.endedAt ?? new Date()) - new Date(started)) / 60000));
  const skipped = BUILDER_ORDER.filter((t) => !ws.documents.some((d) => d.type === t && d.status !== "void"));

  const submit = async () => {
    setBusy(true);
    try {
      const next = await completeConsultation(id, { outcome, sendSummary: summary, documents: picked.filter((p) => drafts.some((d) => d.id === p)) });
      message.success("Consultation completed");
      onDone(next);
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} title="Complete consultation" footer={null} centered width={480} destroyOnHidden>
      <p className={styles.muted}>
        {ws.patient.name} · {ws.appointment.number} · {ws.appointment.status === "IN_SESSION" ? `${minutes} min` : "not started on video"}
      </p>
      <fieldset className={styles.completeBox}>
        <legend>Documents being sent</legend>
        {sent.map((d) => (
          <Checkbox key={d.id} checked disabled>
            {d.typeLabel} · {d.summary} — sent
          </Checkbox>
        ))}
        {drafts.map((d) => (
          <Checkbox key={d.id} checked={picked.includes(d.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, d.id] : p.filter((x) => x !== d.id)))}>
            {d.typeLabel} · {d.summary} — draft, sign & send now
          </Checkbox>
        ))}
        <Checkbox checked={summary} onChange={(e) => setSummary(e.target.checked)}>
          Consultation summary
        </Checkbox>
        {skipped.length > 0 && <small className={styles.muted}>Skipped: {skipped.map((t) => PILL_LABEL[t]).join(", ")}</small>}
      </fieldset>
      <p className={styles.label}>Outcome</p>
      <Segmented block value={outcome} onChange={setOutcome} options={OUTCOMES} />
      <div className={styles.topGap}>
        <Toggle id="complete-summary" label="Send summary to patient" checked={summary} onChange={setSummary} />
      </div>
      <div className={styles.modalActions}>
        <Button variant="secondary" onClick={onClose}>
          Back
        </Button>
        <Button loading={busy} onClick={submit}>
          Mark complete
        </Button>
      </div>
    </Modal>
  );
}
