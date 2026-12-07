"use client";

import { useState } from "react";
import DocStatusBadge from "@/components/shared/documents/DocStatusBadge";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly, timeOnly } from "@/lib/appointments";
import { BUILDER_ORDER, PILL_LABEL } from "@/lib/documents";
import Button from "@/ui-components/buttons/Button";
import DocumentBuilder from "../clinical/DocumentBuilder";
import styles from "./workspace.module.css";

/**
 * Create & send documents (Doctor p.11-13): type pills, the builder for the chosen type (an existing draft
 * of that type for this appointment is reopened), and what was already issued for this consultation.
 */
export default function DocumentsTab({ ws, type, onType, onChanged }) {
  const [viewing, setViewing] = useState(null);
  const [fresh, setFresh] = useState(0); // remount the builder after a send
  const a = ws.appointment;
  const forAppt = ws.documents.filter((d) => d.type !== "summary");
  const draft = forAppt.find((d) => d.type === type && d.status === "draft");
  const appointments = [{ id: a.id, label: `${a.number} · ${dayOnly(a.startsAt)} ${timeOnly(a.startsAt)} · ${a.service.name}` }, ...ws.history.map((h) => ({ id: h.id, label: `${h.number} · ${dayOnly(h.startsAt)} · ${h.service}` }))];

  return (
    <div className={styles.stack}>
      <div className={styles.pillsRow} role="tablist" aria-label="Document type">
        {BUILDER_ORDER.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === type} className={t === type ? styles.typePillOn : styles.typePill} onClick={() => onType(t)}>
            {PILL_LABEL[t]}
            {forAppt.some((d) => d.type === t && d.status === "draft") && <span className={styles.dot} aria-label="draft" />}
          </button>
        ))}
        <span className={styles.muted}>Only send what the patient needs — skipped documents are fine.</span>
      </div>

      {forAppt.length > 0 && (
        <section className={styles.card} aria-labelledby="issued">
          <h2 id="issued" className={styles.eyebrow}>
            Documents for this consultation
          </h2>
          <ul className={styles.issued}>
            {forAppt.map((d) => (
              <li key={d.id}>
                <span>
                  <strong>{d.typeLabel}</strong> · {d.number} · {d.summary}
                </span>
                <DocStatusBadge status={d.status} />
                <Button size="xs" variant="secondary" onClick={() => (d.status === "draft" ? onType(d.type) : setViewing(d))}>
                  {d.status === "draft" ? "Edit" : "View"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ws.editable || draft ? (
        <DocumentBuilder
          key={`${type}-${fresh}`}
          type={type}
          docId={draft?.id ?? null}
          patient={ws.patient}
          prescriber={ws.prescriber}
          appointments={appointments}
          appointmentId={a.id}
          diagnoses={ws.note?.diagnoses ?? []}
          onSaved={onChanged}
          onSent={() => {
            setFresh((n) => n + 1);
            onChanged();
          }}
        />
      ) : (
        <p className={styles.notice}>This appointment was cancelled or missed. Create documents from the patient&apos;s profile instead.</p>
      )}
      <PdfViewer role="doctor" doc={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
