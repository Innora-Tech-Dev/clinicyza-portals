"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { App } from "antd";
import DocumentSheet from "@/components/shared/documents/DocumentSheet";
import { saveBlob } from "@/lib/api";
import { DOC_TYPES, emptyData, newKey } from "@/lib/documents";
import { createDocument, documentPdf, getDocument, safetyCheck, sendDocument, updateDocument } from "@/services/clinical";
import { getSignature, saveSignature } from "@/services/doctor";
import Button from "@/ui-components/buttons/Button";
import SignaturePad from "@/ui-components/clinical/SignaturePad";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import CertificateForm from "./builders/CertificateForm";
import LabOrderForm from "./builders/LabOrderForm";
import PrescriptionForm, { blockingOf, overrideOk } from "./builders/PrescriptionForm";
import RadiologyForm from "./builders/RadiologyForm";
import ReferralForm from "./builders/ReferralForm";
import SickNoteForm from "./builders/SickNoteForm";
import IcdPicker from "./IcdPicker";
import styles from "./clinical.module.css";

const FORMS = { certificate: CertificateForm, sick_note: SickNoteForm, referral: ReferralForm, lab_order: LabOrderForm, radiology_order: RadiologyForm };

/**
 * One document builder for every type (Doctor p.11-13): form on the left, live A4 preview on the right,
 * actions at the bottom. Works on a new document (created on first save) or an existing draft.
 *
 *   patient       identity from the workspace / patient profile ({ id, name, dob, gender, allergies, medications, pharmacy… })
 *   prescriber    auto-filled doctor card
 *   appointments  [{ id, label }] the doctor can link; `appointmentId` pre-selects one
 *   diagnoses     default diagnoses (from the consultation notes)
 *   onSent(doc)   after a successful send · onSaved(doc) after a draft save
 */
export default function DocumentBuilder({ type, docId = null, patient, prescriber, appointments = [], appointmentId = null, diagnoses: defaultDiagnoses = [], onSaved, onSent }) {
  const { message } = App.useApp();
  const [doc, setDoc] = useState({ id: docId, number: null, loaded: !docId, error: null });
  const [data, setData] = useState(() => withKeys({ ...emptyData(type, { pharmacy: patient?.pharmacy?.id ?? null, medications: patient?.medications ?? [] }), ...(type === "prescription" && patient?.pharmacy?.id && { pharmacyName: patient.pharmacy.name }) }));
  const [diagnoses, setDiagnoses] = useState(defaultDiagnoses);
  const [appointment, setAppointment] = useState(appointmentId);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(null);
  const [safety, setSafety] = useState({});
  const [signature, setSignature] = useState({ url: null, loaded: false, drawing: false });
  const dirty = useRef(false);

  // Existing draft
  useEffect(() => {
    if (!docId) return undefined;
    let live = true;
    getDocument(docId)
      .then((d) => {
        if (!live) return;
        setDoc({ id: d.id, number: d.number, loaded: true, error: null, status: d.status });
        setData(withKeys(d.data));
        setDiagnoses(d.diagnoses ?? []);
        setAppointment(d.appointment?.id ?? null);
      })
      .catch((e) => live && setDoc({ id: docId, loaded: true, error: e.message }));
    return () => {
      live = false;
    };
  }, [docId]);

  // Doctor's saved signature (shown on the preview and the PDF)
  const loadSignature = useCallback(() => {
    getSignature()
      .then((blob) => setSignature((s) => ({ ...s, url: URL.createObjectURL(blob), loaded: true, drawing: false })))
      .catch(() => setSignature((s) => ({ ...s, url: null, loaded: true, drawing: true })));
  }, []);
  useEffect(() => {
    const t = setTimeout(loadSignature, 0);
    return () => clearTimeout(t);
  }, [loadSignature]);

  // Live safety check for prescriptions (debounced)
  const medKey = type === "prescription" ? (data.items ?? []).map((i) => `${i.key}:${i.medication ?? ""}`).join("|") : "";
  useEffect(() => {
    if (type !== "prescription" || !patient?.id) return undefined;
    const items = (data.items ?? []).filter((i) => i.medication).map((i) => ({ key: i.key, medication: i.medication }));
    if (!items.length) {
      const t = setTimeout(() => setSafety({}), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      safetyCheck({ patient: patient.id, appointment, items })
        .then((r) => setSafety(Object.fromEntries(r.results.map((x) => [x.key, x]))))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-check only when the medication list changes
  }, [medKey, patient?.id, appointment, type]);

  const set = (patch) => {
    dirty.current = true;
    setData((d) => ({ ...d, ...patch }));
  };

  const unresolved = type === "prescription" ? (data.items ?? []).filter((i) => blockingOf(safety[i.key]).length && !overrideOk(i.override)) : [];
  const hidden = unresolved.map((i) => i.key);

  const payload = () => ({ appointment: appointment || null, diagnoses, data: stripKeys(type, data) });
  const save = async ({ quiet = false, notify = true } = {}) => {
    setErrors([]);
    const saved = doc.id ? await updateDocument(doc.id, payload()) : await createDocument({ type, patient: patient.id, ...payload() });
    setDoc((d) => ({ ...d, id: saved.id, number: saved.number, status: saved.status }));
    dirty.current = false;
    if (!quiet) message.success(`Draft ${saved.number} saved`);
    if (notify) onSaved?.(saved);
    return saved;
  };
  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      setErrors(e.details ?? []);
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const send = (toPharmacy) =>
    run(toPharmacy ? "pharmacy" : "patient", async () => {
      const saved = await save({ quiet: true, notify: false });
      const sent = await sendDocument(saved.id, { toPatient: true, toPharmacy, ...(toPharmacy && data.pharmacy && { pharmacy: data.pharmacy }) });
      message.success(toPharmacy ? `${sent.number} sent to the pharmacy and the patient` : `${sent.number} sent to ${patient.name}`);
      onSent?.(sent);
    });
  const pdf = (mode) =>
    run(mode, async () => {
      const saved = dirty.current || !doc.id ? await save({ quiet: true, notify: false }) : { id: doc.id, number: doc.number };
      const blob = await documentPdf("doctor", saved.id);
      if (mode === "download") saveBlob(blob, `${saved.number}-draft.pdf`);
      else {
        const url = URL.createObjectURL(blob);
        const w = window.open(url, "_blank", "noopener");
        if (!w) message.info("Allow pop-ups to print, or use Download PDF.");
      }
    });
  const storeSignature = (dataUrl) =>
    run("signature", async () => {
      await saveSignature(dataUrl);
      message.success("Signature saved to your profile");
      loadSignature();
    });

  const Form = FORMS[type];
  const pharmacyName = type === "prescription" && data.pharmacy ? data.pharmacyName || (patient?.pharmacy?.id === data.pharmacy ? patient.pharmacy.name : "") : null;

  if (doc.error) return <ErrorState title="Couldn't open this document" description={doc.error} />;
  if (!doc.loaded) return <SkeletonLines lines={8} />;
  if (doc.status && doc.status !== "draft") return <p className={styles.muted}>This document was already sent. Open it from the list to view, duplicate or reissue it.</p>;

  return (
    <div className={styles.builder}>
      <div className={styles.builderForm}>
        <section className={styles.card}>
          <div className={styles.linkRow}>
            <SelectField
              id={`${type}-appointment`}
              label="Link appointment"
              allowClear
              placeholder="Not linked to an appointment"
              value={appointment ?? undefined}
              onChange={(v) => {
                dirty.current = true;
                setAppointment(v ?? null);
              }}
              options={appointments.map((a) => ({ value: a.id, label: a.label }))}
            />
            {appointment && (
              <span className={styles.okChip}>
                <Icon name="check" size={14} strokeWidth={2.4} /> Appointment selected
              </span>
            )}
          </div>
        </section>

        <section className={styles.card} aria-labelledby={`${type}-prescriber`}>
          <div className={styles.cardHead}>
            <h3 id={`${type}-prescriber`} className={styles.cardTitle}>
              {type === "prescription" ? "Prescriber" : "Doctor"}
            </h3>
            <span className={styles.lavenderChip}>Auto-filled · read-only</span>
          </div>
          <dl className={styles.prescriber}>
            <Item label="Name" value={prescriber?.name} />
            <Item label="Specialty" value={prescriber?.specialty || prescriber?.title} />
            <Item label="Registration no." value={prescriber?.registrationNumber || "Not on file — ask an admin"} />
            <Item label="Licensing authority" value={prescriber?.licensingAuthority} />
            <Item label="Phone" value={prescriber?.phone} />
            <Item label="Email" value={prescriber?.email} />
            <Item label="Clinic address" value={prescriber?.clinicAddress} />
          </dl>
        </section>

        {type !== "prescription" && (
          <section className={styles.card}>
            <h3 className={styles.cardTitle}>{DOC_TYPES[type].label}</h3>
            {type !== "lab_order" && type !== "radiology_order" && (
              <div className={styles.spaced}>
                <IcdPicker id={`${type}-icd`} value={diagnoses} onChange={(v) => ((dirty.current = true), setDiagnoses(v))} />
              </div>
            )}
            <Form data={data} set={set} errors={errors} patient={patient} diagnoses={diagnoses} />
          </section>
        )}
        {type === "prescription" && (
          <>
            <section className={styles.card}>
              <IcdPicker id="rx-icd" value={diagnoses} onChange={(v) => ((dirty.current = true), setDiagnoses(v))} />
            </section>
            <PrescriptionForm data={data} set={set} errors={errors} patient={patient} safety={safety} />
          </>
        )}

        <section className={styles.card} aria-labelledby={`${type}-signature`}>
          <div className={styles.cardHead}>
            <h3 id={`${type}-signature`} className={styles.cardTitle}>
              Signature
            </h3>
            {signature.url && !signature.drawing && (
              <Button size="xs" variant="secondary" onClick={() => setSignature((s) => ({ ...s, drawing: true }))}>
                Draw new
              </Button>
            )}
          </div>
          {signature.drawing || !signature.url ? (
            <>
              {!signature.url && signature.loaded && <p className={styles.muted}>Save your signature once — it&apos;s added to every document you sign.</p>}
              <SignaturePad onSave={storeSignature} height={140} />
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private signature blob URL
            <img className={styles.savedSignature} src={signature.url} alt="Your saved signature" />
          )}
          {errors.find((e) => e.field === "signature") && <p className={styles.fieldError}>{errors.find((e) => e.field === "signature").message}</p>}
        </section>
      </div>

      <aside className={styles.builderPreview} aria-label="Live preview">
        <div className={styles.previewHead}>
          <span>Live preview · A4</span>
          <small>Updates as you type</small>
        </div>
        <DocumentSheet type={type} number={doc.number ?? `${DOC_TYPES[type].label} · new`} data={data} diagnoses={diagnoses} prescriber={prescriber ?? {}} patient={patient ?? {}} signatureUrl={signature.url} hidden={hidden} pharmacyName={pharmacyName} />
      </aside>

      <div className={styles.actionBar} role="region" aria-label="Document actions">
        <span className={unresolved.length ? styles.blockMsg : styles.muted}>
          {unresolved.length ? (
            <>
              <Icon name="ban" size={16} /> {unresolved.length} contraindication{unresolved.length > 1 ? "s" : ""} to resolve before sending
            </>
          ) : (
            "Only send what the patient needs — skipped documents are fine."
          )}
        </span>
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" iconLeft="doc" loading={busy === "print"} onClick={() => pdf("print")}>
            Print
          </Button>
          <Button variant="secondary" size="sm" loading={busy === "save"} onClick={() => run("save", () => save())}>
            Save draft
          </Button>
          <Button variant="secondary" size="sm" iconLeft="download" loading={busy === "download"} onClick={() => pdf("download")}>
            Download PDF
          </Button>
          {type === "prescription" && (
            <Button variant="soft" size="sm" disabled={Boolean(unresolved.length) || !data.pharmacy || !signature.url} loading={busy === "pharmacy"} onClick={() => send(true)} title={!data.pharmacy ? "Choose a pharmacy first" : undefined}>
              Send to pharmacy
            </Button>
          )}
          <Button size="sm" iconLeft="send" disabled={Boolean(unresolved.length) || !signature.url} loading={busy === "patient"} onClick={() => send(false)} title={!signature.url ? "Save your signature first" : undefined}>
            {type === "sick_note" ? "Sign & send" : "Send to patient"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Item({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}

/** Prescription items need a stable key for the safety results and React lists. */
function withKeys(data) {
  if (!data?.items) return data ?? {};
  return { ...data, items: data.items.map((i) => ({ ...i, key: i.key ?? newKey() })) };
}
function stripKeys(type, data) {
  if (type !== "prescription") return data;
  return { ...data, items: (data.items ?? []).filter((i) => i.medication).map((i) => ({ ...i, days: i.days ?? null })) };
}
