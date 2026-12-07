"use client";

import { useEffect, useState } from "react";
import { Modal } from "antd";
import { DURATION_LABEL, OUTCOME_LABEL, dayOnly } from "@/lib/appointments";
import { diagnosisLabel } from "@/lib/documents";
import { saveBlob } from "@/lib/api";
import { appointmentFile } from "@/services/appointments";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import styles from "./workspace.module.css";

/** Overview tab (spec M7): reason, intake answers, images with lightbox, previous visit summary. */
export default function OverviewTab({ ws, onNotes }) {
  const a = ws.appointment;
  const intake = a.intake ?? {};
  const p = ws.patient;
  return (
    <div className={styles.stack}>
      <section className={styles.card} aria-labelledby="ov-reason">
        <h2 id="ov-reason" className={styles.cardTitle}>
          Reason for visit
        </h2>
        <p className={styles.reason}>{intake.reason || "No reason given."}</p>
        <dl className={styles.facts}>
          <Fact label="How long" value={DURATION_LABEL[intake.duration] ?? "—"} />
          <Fact label="Urgency" value={{ routine: "Routine", soon: "Soon", urgent: "Urgent" }[a.urgency] ?? "Routine"} />
          <Fact label="Language" value={a.language ?? "—"} />
          <Fact label="Allergies" value={p.allergies.length ? p.allergies.join(", ") : "None known"} warn={p.allergies.length > 0} />
          <Fact label="Current medications" value={p.medications.length ? p.medications.join(", ") : "None"} />
          <Fact label="Pharmacy" value={intake.pharmacy?.name ?? p.pharmacy?.name ?? "—"} />
          <Fact label="Health details confirmed" value={intake.healthConfirmed ? "Yes, at booking" : "Not confirmed"} />
        </dl>
      </section>

      {intake.files?.length > 0 && <Files appointmentId={a.id} files={intake.files} />}

      {ws.quickNotes && (
        <section className={styles.card} aria-labelledby="ov-quick">
          <h2 id="ov-quick" className={styles.cardTitle}>
            Quick notes from the call
          </h2>
          <p className={styles.reason}>{ws.quickNotes}</p>
          <p className={styles.muted}>These were copied into Subjective when the notes opened.</p>
        </section>
      )}

      <section className={styles.card} aria-labelledby="ov-prev">
        <h2 id="ov-prev" className={styles.cardTitle}>
          Previous visit
        </h2>
        {ws.previous ? (
          <div className={styles.prev}>
            <p>
              <strong>{dayOnly(ws.previous.startsAt)}</strong> · {ws.previous.service} · {ws.previous.number}
              {ws.previous.outcome && ` · ${OUTCOME_LABEL[ws.previous.outcome]}`}
            </p>
            {ws.previous.diagnoses.length > 0 && <p>Diagnosis: {ws.previous.diagnoses.map(diagnosisLabel).join("; ")}</p>}
            {ws.previous.plan && <p className={styles.muted}>Plan: {ws.previous.plan}</p>}
            {ws.previous.documents.length > 0 && <p className={styles.muted}>Documents: {ws.previous.documents.map((d) => d.number).join(", ")}</p>}
          </div>
        ) : (
          <p className={styles.muted}>This is the first visit with you.</p>
        )}
      </section>
      <div>
        <Button onClick={onNotes} iconLeft="pencil">
          Write consultation notes
        </Button>
      </div>
    </div>
  );
}

function Fact({ label, value, warn = false }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={warn ? styles.warnText : undefined}>{value}</dd>
    </div>
  );
}

/** Intake photos: thumbnails + lightbox; PDFs download. */
function Files({ appointmentId, files }) {
  const [urls, setUrls] = useState({});
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const made = [];
    let live = true;
    files
      .filter((f) => f.contentType.startsWith("image/"))
      .forEach((f) =>
        appointmentFile("doctor", appointmentId, f.id)
          .then((blob) => {
            const url = URL.createObjectURL(blob);
            made.push(url);
            if (live) setUrls((u) => ({ ...u, [f.id]: url }));
          })
          .catch(() => {}),
      );
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [appointmentId, files]);
  const download = (f) => appointmentFile("doctor", appointmentId, f.id).then((b) => saveBlob(b, f.name));
  return (
    <section className={styles.card} aria-labelledby="ov-files">
      <h2 id="ov-files" className={styles.cardTitle}>
        Photos & files from the patient
      </h2>
      <ul className={styles.thumbs}>
        {files.map((f, i) => (
          <li key={f.id}>
            {f.contentType.startsWith("image/") ? (
              <button type="button" className={styles.thumb} onClick={() => setOpen(f)} aria-label={`Open photo ${i + 1}: ${f.name}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- private blob URL */}
                {urls[f.id] ? <img src={urls[f.id]} alt="" /> : <span>Photo {i + 1}</span>}
              </button>
            ) : (
              <button type="button" className={styles.thumb} onClick={() => download(f)} aria-label={`Download ${f.name}`}>
                <Icon name="doc" size={24} />
                <span>{f.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <Modal open={Boolean(open)} onCancel={() => setOpen(null)} footer={null} width={860} centered title={open?.name}>
        {/* eslint-disable-next-line @next/next/no-img-element -- private blob URL */}
        {open && urls[open.id] && <img src={urls[open.id]} alt={open.name} className={styles.lightbox} />}
      </Modal>
    </section>
  );
}
