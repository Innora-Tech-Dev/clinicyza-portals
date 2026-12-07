"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import { useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { saveBlob } from "@/lib/api";
import { dayOnly } from "@/lib/appointments";
import { diagnosisLabel, todayIso } from "@/lib/documents";
import { addRecord, getRecord, intakeFile, listRecords, myPatients, recordFile, updateRecord } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import FileDropzone from "@/ui-components/upload/FileDropzone";
import { Day } from "../clinical/builders/fields";
import styles from "./patients.module.css";

const TYPE_TONE = { consultation_note: "violet", lab_result: "info", imaging: "lavender", uploaded_doc: "neutral" };
const TYPE_LABEL = { consultation_note: "Consultation notes", lab_result: "Lab results", imaging: "Imaging", uploaded_doc: "Uploaded docs" };

/** Medical records (Doctor p.22): cross-patient search, type filter, viewer drawer, add record. */
export default function RecordsMain() {
  const params = useSearchParams();
  const [filters, setFilters] = useState({ type: "all", search: "", patient: params.get("patient") ?? "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [openRow, setOpenRow] = useState(params.get("open") ? { id: params.get("open"), kind: "record" } : null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => listRecords(filters).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);

  const c = data?.counts;
  return (
    <>
      <PageHeader title="Medical records" description="Notes, results, imaging and uploads for your patients." actions={<Button iconLeft="plus" onClick={() => setAdding(true)}>Add record</Button>} />
      <div className={styles.toolbar}>
        <FilterTabs
          value={filters.type}
          onChange={(v) => setFilters((f) => ({ ...f, type: v, page: 1 }))}
          options={[{ value: "all", label: `All${c ? ` ${c.all}` : ""}` }, ...Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label: `${label}${c ? ` ${c[value]}` : ""}` }))]}
        />
        <SearchField id="records-search" aria-label="Search records" placeholder="Search patient or title" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))} />
      </div>
      {filters.patient && (
        <p className={styles.filterNote}>
          Showing one patient&apos;s records.{" "}
          <button type="button" className={styles.link} onClick={() => setFilters((f) => ({ ...f, patient: "", page: 1 }))}>
            Show all patients
          </button>
        </p>
      )}
      {error ? (
        <ErrorState title="Couldn't load records" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : !data.items.length ? (
        <EmptyState icon="folder" title="No records yet" description="Consultation notes appear when you complete a consultation. Add lab results or imaging reports with “Add record”." />
      ) : (
        <ul className={styles.recordGrid}>
          {data.items.map((r) => (
            <li key={r.id}>
              <button type="button" className={styles.recordCard} onClick={() => setOpenRow(r)}>
                <strong>{r.title}</strong>
                <small>{[r.patient?.name, r.source].filter(Boolean).join(" · ")}</small>
                <span className={styles.recordFoot}>
                  <StatusBadge tone={TYPE_TONE[r.type]} icon={null} size="sm">
                    {r.typeLabel}
                  </StatusBadge>
                  <small>{dayOnly(r.date)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > data.pageSize && (
        <div className={styles.pager}>
          <Button size="sm" variant="secondary" disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
            Previous
          </Button>
          <span className={styles.muted}>
            Page {data.page} of {Math.ceil(data.total / data.pageSize)}
          </span>
          <Button size="sm" variant="secondary" disabled={data.page * data.pageSize >= data.total} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
            Next
          </Button>
        </div>
      )}
      <RecordDrawer row={openRow} onClose={() => setOpenRow(null)} onChanged={load} />
      <AddRecordModal open={adding} patient={filters.patient} onClose={() => setAdding(false)} onAdded={() => (setAdding(false), load())} />
    </>
  );
}

function RecordDrawer({ row, onClose, onChanged }) {
  const { message } = App.useApp();
  const [state, setState] = useState({ id: null, record: null, url: null, blob: null, error: null });
  const [comment, setComment] = useState("");
  const id = row?.id ?? null;

  useEffect(() => {
    if (!row) return undefined;
    let live = true;
    let url = null;
    (async () => {
      try {
        const record = row.kind === "intake" ? row : await getRecord(row.id);
        let blob = null;
        if (record.hasFile) blob = row.kind === "intake" ? await intakeFile(row.appointmentId, row.fileId) : await recordFile(row.id);
        if (!live) return;
        url = blob ? URL.createObjectURL(blob) : null;
        setState({ id: row.id, record, url, blob, error: null });
        setComment(record.doctorComment ?? "");
      } catch (e) {
        if (live) setState({ id: row.id, record: null, url: null, blob: null, error: e.message });
      }
    })();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [row]);

  const current = state.id === id ? state : { record: null };
  const r = current.record;
  const save = async (patch) => {
    try {
      const next = await updateRecord(r.id, patch);
      setState((s) => ({ ...s, record: next }));
      message.success("Saved");
      onChanged();
    } catch (e) {
      message.error(e.message);
    }
  };
  return (
    <Drawer
      open={Boolean(row)}
      onClose={onClose}
      eyebrow={r?.typeLabel ?? row?.typeLabel}
      title={r?.title ?? row?.title}
      width={680}
      footer={
        r?.hasFile && (
          <Button variant="secondary" iconLeft="download" disabled={!current.blob} onClick={() => saveBlob(current.blob, r.file?.name ?? r.title)}>
            Download
          </Button>
        )
      }
    >
      {current.error ? (
        <ErrorState title="Couldn't open this record" description={current.error} />
      ) : !r ? (
        <SkeletonLines lines={8} />
      ) : (
        <div className={styles.drawerStack}>
          <p className={styles.muted}>{[r.patient?.name, r.source, dayOnly(r.date)].filter(Boolean).join(" · ")}</p>
          {r.note && (
            <div className={styles.noteView}>
              <p className={styles.muted}>Written by {r.note.doctor}</p>
              {r.note.diagnoses?.length > 0 && <p><strong>Diagnosis:</strong> {r.note.diagnoses.map(diagnosisLabel).join("; ")}</p>}
              {["subjective", "objective", "assessment", "plan"].map((k) => r.note[k] ? <p key={k}><strong>{k[0].toUpperCase()}:</strong> {r.note[k]}</p> : null)}
              {r.note.privateNote && <p className={styles.private}><strong>Private note:</strong> {r.note.privateNote}</p>}
            </div>
          )}
          {current.url && ((r.file?.contentType ?? "").startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(r.title)) ? (
            // eslint-disable-next-line @next/next/no-img-element -- private blob URL
            <img src={current.url} alt={r.title} className={styles.recordImage} />
          ) : current.url ? (
            <iframe src={current.url} title={r.title} className={styles.recordFrame} />
          ) : null}
          {r.kind !== "intake" && r.type !== "consultation_note" && (
            <>
              <TextAreaField id="record-comment" label="Doctor's comment" rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
              <div className={styles.drawerActions}>
                <Button size="sm" variant="secondary" disabled={comment === (r.doctorComment ?? "")} onClick={() => save({ doctorComment: comment })}>
                  Save comment
                </Button>
                <Toggle id="record-share" label="Share with patient" checked={r.sharedWithPatient} onChange={(v) => save({ sharedWithPatient: v })} />
              </div>
            </>
          )}
        </div>
      )}
    </Drawer>
  );
}

function AddRecordModal({ open, patient: presetPatient, onClose, onAdded }) {
  const { message } = App.useApp();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ patient: presetPatient || null, type: "lab_result", title: "", source: "", recordDate: todayIso(), doctorComment: "", sharedWithPatient: false });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState([]);
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => myPatients({ search }).then((d) => setPatients(d.items)).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [open, search]);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const err = (f) => errors.find((e) => e.field === f)?.message;
  const submit = async () => {
    setBusy(true);
    setErrors([]);
    try {
      await addRecord(form, file);
      message.success("Record added");
      setFile(null);
      onAdded();
    } catch (e) {
      setErrors(e.details ?? [{ field: "file", message: e.message }]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onCancel={onClose} title="Add record" footer={null} centered width={520} destroyOnHidden>
      <div className={styles.modalStack}>
        <SelectField id="rec-patient" label="Patient" showSearch={{ filterOption: false, onSearch: setSearch }} placeholder="Search your patients" value={form.patient ?? undefined} onChange={(v) => set({ patient: v })} options={patients.map((p) => ({ value: p.id, label: `${p.name}${p.patientNumber ? ` · ${p.patientNumber}` : ""}` }))} message={err("patient")} status={err("patient") && "error"} />
        <SelectField id="rec-type" label="Type" value={form.type} onChange={(v) => set({ type: v })} options={[{ value: "lab_result", label: "Lab result" }, { value: "imaging", label: "Imaging report" }, { value: "uploaded_doc", label: "Other document" }]} />
        <TextField id="rec-title" label="Title" placeholder="e.g. Full blood count + INR" value={form.title} onChange={(e) => set({ title: e.target.value })} />
        <TextField id="rec-source" label="Source" placeholder="e.g. Synlab Madrid" value={form.source} onChange={(e) => set({ source: e.target.value })} />
        <Day id="rec-date" label="Date" value={form.recordDate} onChange={(v) => set({ recordDate: v })} />
        <FileDropzone accept=".pdf,.jpg,.jpeg,.png" maxSizeMb={4} multiple={false} onFiles={(files) => setFile(files[0] ?? null)} files={file ? [{ name: file.name, done: true }] : []} />
        {err("file") && <p className={styles.error}>{err("file")}</p>}
        <TextAreaField id="rec-comment" label="Doctor's comment (optional)" rows={2} maxLength={2000} value={form.doctorComment} onChange={(e) => set({ doctorComment: e.target.value })} />
        <Toggle id="rec-share" label="Share with patient" checked={form.sharedWithPatient} onChange={(v) => set({ sharedWithPatient: v })} />
      </div>
      <div className={styles.modalActions}>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button loading={busy} disabled={!form.patient || !file} onClick={submit}>
          Add record
        </Button>
      </div>
    </Modal>
  );
}
