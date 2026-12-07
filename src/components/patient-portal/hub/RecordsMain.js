"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { saveBlob } from "@/lib/api";
import { dayOnly } from "@/lib/appointments";
import { myRecordFile, myRecords, uploadMyRecord } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import TextField from "@/ui-components/inputs/TextField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import FileDropzone from "@/ui-components/upload/FileDropzone";
import styles from "./hub.module.css";

const CATS = { all: "All", consultation_note: "Consultations", lab_result: "Lab results", imaging: "Imaging", uploaded_doc: "Uploads" };

/** Medical records (Patient p.28): health summary, timeline by month, filters, upload. */
export default function RecordsMain() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState("all");
  const [viewing, setViewing] = useState(null);
  const [upload, setUpload] = useState(false);
  const load = useCallback(() => myRecords().then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const open = async (r) => {
    if (r.kind === "summary") return setViewing({ id: r.id, number: r.title, typeLabel: "Consultation summary", status: "viewed" });
    try {
      saveBlob(await myRecordFile(r.id), r.title);
    } catch (e) {
      message.error(e.message);
    }
  };
  const items = (data?.items ?? []).filter((r) => cat === "all" || r.category === cat);
  const months = [];
  for (const r of items) {
    const m = new Date(r.date).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    if (months.at(-1)?.m !== m) months.push({ m, rows: [] });
    months.at(-1).rows.push(r);
  }
  const s = data?.summary;
  return (
    <div className={styles.page}>
      <PageHeader title="Medical records" description="Results and reports your doctors shared, consultation summaries and your own uploads." actions={<Button iconLeft="upload" onClick={() => setUpload(true)}>Upload a record</Button>} />
      {s && (
        <section className={styles.card} aria-labelledby="hs">
          <h2 id="hs" className={styles.cardTitle}>
            Health summary
          </h2>
          <dl className={styles.facts} style={{ marginTop: 12 }}>
            <div><dt>Allergies</dt><dd>{s.allergies.join(", ") || "None recorded"}</dd></div>
            <div><dt>Conditions</dt><dd>{s.conditions.join(", ") || "None recorded"}</dd></div>
            <div><dt>Medications</dt><dd>{s.medications.join(", ") || "None recorded"}</dd></div>
            <div><dt>Blood type · height · weight</dt><dd>{[s.bloodType, s.heightCm && `${s.heightCm} cm`, s.weightKg && `${s.weightKg} kg`].filter(Boolean).join(" · ") || "—"}</dd></div>
          </dl>
        </section>
      )}
      <FilterTabs value={cat} onChange={setCat} options={Object.entries(CATS).map(([value, label]) => ({ value, label }))} />
      {error ? (
        <ErrorState title="Couldn't load your records" description={error} />
      ) : !data ? (
        <SkeletonLines lines={5} />
      ) : !items.length ? (
        <EmptyState icon="folder" title="No records yet" description="Upload results you already have, or they'll appear here after your consultations." />
      ) : (
        months.map(({ m, rows }) => (
          <div key={m}>
            <p className={styles.month}>{m}</p>
            <ul className={styles.list}>
              {rows.map((r) => (
                <li key={r.id} className={styles.row}>
                  <span className={styles.grow}>
                    <strong>{r.title}</strong>
                    <small>
                      {CATS[r.category]} · {r.source} · {dayOnly(r.date)}
                    </small>
                    {r.comment && <small>Doctor&apos;s comment: {r.comment}</small>}
                  </span>
                  {r.hasFile && (
                    <Button size="sm" variant="secondary" onClick={() => open(r)}>
                      {r.kind === "summary" ? "Open" : "Download"}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      <PdfViewer role="patient" doc={viewing} onClose={() => setViewing(null)} />
      {upload && <UploadModal onClose={() => setUpload(false)} onDone={() => (setUpload(false), load())} />}
    </div>
  );
}

function UploadModal({ onClose, onDone }) {
  const { message } = App.useApp();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await uploadMyRecord({ title }, file);
      message.success("Record added");
      onDone();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onCancel={onClose} title="Upload a record" footer={null} centered width={480}>
      <div className={styles.page} style={{ gap: 12, marginTop: 12 }}>
        <TextField id="rec-title" label="Title" placeholder="e.g. Blood test March 2026" value={title} onChange={(e) => setTitle(e.target.value)} />
        <FileDropzone accept=".pdf,.jpg,.jpeg,.png" maxSizeMb={4} multiple={false} onFiles={(f) => setFile(f[0] ?? null)} files={file ? [{ name: file.name, done: true }] : []} />
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!file} onClick={submit}>Upload</Button>
        </div>
      </div>
    </Modal>
  );
}
