"use client";

import { useState } from "react";
import { Modal } from "antd";
import Button from "@/ui-components/buttons/Button";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import styles from "./documents.module.css";

/** Void with reason (Doctor p.23 "Void asks for a reason and notifies the patient and pharmacy"). */
export default function VoidModal({ doc, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason.trim());
      setReason("");
    } catch (e) {
      setError(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={Boolean(doc)} onCancel={onClose} title={`Void ${doc?.number ?? ""}?`} footer={null} centered width={460} destroyOnHidden>
      <p className={styles.muted}>
        {doc?.status === "draft" ? "The draft is withdrawn and can't be sent." : "The document becomes invalid on its verification page. The patient is told by email (without details), and the pharmacy too if it received it."}
      </p>
      <TextAreaField id="void-reason" label="Reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} message={error} status={error ? "error" : undefined} />
      <div className={styles.modalActions}>
        <Button variant="secondary" onClick={onClose}>
          Keep it
        </Button>
        <Button variant="destructive" loading={busy} disabled={reason.trim().length < 5} onClick={submit}>
          Void document
        </Button>
      </div>
    </Modal>
  );
}
