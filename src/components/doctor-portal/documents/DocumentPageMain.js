"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import DocStatusBadge from "@/components/shared/documents/DocStatusBadge";
import { saveBlob } from "@/lib/api";
import { dayOnly, timeOnly } from "@/lib/appointments";
import { DOC_TYPES, diagnosisLabel } from "@/lib/documents";
import { documentPdf, duplicateDocument, getDocument, patientProfile, pharmacyOptions, reissueDocument, sendDocument, voidDocument } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import DocumentBuilder from "../clinical/DocumentBuilder";
import VoidModal from "./VoidModal";
import styles from "./documents.module.css";

/**
 * /doctor/documents/new?type=&patient=&appointment=  → builder for a new document
 * /doctor/documents/{id}                              → builder (draft) or the signed PDF with actions
 */
export default function DocumentPageMain({ id }) {
  const router = useRouter();
  const params = useSearchParams();
  const isNew = id === "new";
  const [state, setState] = useState({ doc: null, profile: null, error: null });

  const load = useCallback(async () => {
    try {
      const doc = isNew ? null : await getDocument(id);
      const patientId = isNew ? params.get("patient") : doc.patient.id;
      const profile = await patientProfile(patientId);
      setState({ doc, profile, error: null });
    } catch (e) {
      setState({ doc: null, profile: null, error: e });
    }
  }, [id, isNew, params]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (state.error) return <ErrorState title={state.error.status === 403 ? "Not one of your patients" : "Couldn't open this document"} description={state.error.message} />;
  if (!state.profile) return <SkeletonLines lines={10} />;

  const type = isNew ? params.get("type") : state.doc.type;
  if (!DOC_TYPES[type]) return <ErrorState title="Unknown document type" />;
  const { profile, doc } = state;
  const appointments = profile.appointments.map((a) => ({ id: a.id, label: `${a.number} · ${dayOnly(a.startsAt)} ${timeOnly(a.startsAt)} · ${a.service}` }));

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <Link href={DOC_TYPES[type].path ?? "/doctor/dashboard"} className={styles.back}>
          <Icon name="back" size={16} /> {DOC_TYPES[type].plural}
        </Link>
        <h1 className={styles.title}>
          {doc ? `${DOC_TYPES[type].label} ${doc.number}` : DOC_TYPES[type].newLabel} · {profile.patient.name}
        </h1>
        {doc && <DocStatusBadge status={doc.status} size="md" />}
      </div>
      {!doc || doc.status === "draft" ? (
        <DocumentBuilder
          type={type}
          docId={doc?.id ?? null}
          patient={profile.patient}
          prescriber={profile.prescriber}
          appointments={appointments}
          appointmentId={doc ? null : params.get("appointment")}
          diagnoses={doc?.diagnoses ?? []}
          onSaved={(d) => isNew && router.replace(`/doctor/documents/${d.id}`, { scroll: false })}
          onSent={(d) => router.replace(`/doctor/documents/${d.id}?sent=1`)}
        />
      ) : (
        <SentDocument doc={doc} onChanged={load} />
      )}
    </div>
  );
}

/** A sent / void document: the signed PDF, delivery facts and actions. */
function SentDocument({ doc, onChanged }) {
  const router = useRouter();
  const { message } = App.useApp();
  const [pdf, setPdf] = useState({ id: null, url: null, blob: null });
  const [voiding, setVoiding] = useState(false);
  const [pharmacies, setPharmacies] = useState([]);
  const [pharmacy, setPharmacy] = useState(doc.pharmacy?.id ?? null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    let url;
    let live = true;
    documentPdf("doctor", doc.id).then((blob) => {
      if (!live) return;
      url = URL.createObjectURL(blob);
      setPdf({ id: doc.id, url, blob });
    });
    if (doc.type === "prescription") pharmacyOptions({ country: doc.patientInfo?.country }).then((p) => live && setPharmacies(p)).catch(() => {});
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, doc.type, doc.patientInfo?.country]);

  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const live = doc.status === "sent" || doc.status === "viewed";
  return (
    <div className={styles.sentLayout}>
      <div>{pdf.url ? <iframe className={styles.frame} src={pdf.url} title={`${doc.number} PDF`} /> : <SkeletonLines lines={10} />}</div>
      <aside className={styles.sideCard}>
        <dl className={styles.facts}>
          <Fact label="Patient" value={doc.patient?.name} />
          <Fact label="Sent" value={doc.sentAt ? `${dayOnly(doc.sentAt)} ${timeOnly(doc.sentAt)}` : "—"} />
          <Fact label="Viewed by patient" value={doc.viewedAt ? `${dayOnly(doc.viewedAt)} ${timeOnly(doc.viewedAt)}` : "Not yet"} />
          {doc.appointment && <Fact label="Appointment" value={doc.appointment.number} />}
          {doc.diagnoses?.length > 0 && <Fact label="Diagnosis" value={doc.diagnoses.map(diagnosisLabel).join("; ")} />}
          {doc.type === "prescription" && <Fact label="Pharmacy" value={doc.sentToPharmacyAt ? `${doc.pharmacy?.name ?? ""} · sent ${dayOnly(doc.sentToPharmacyAt)}${doc.dispensedAt ? " · dispensed" : doc.pharmacyOpenedAt ? " · opened" : ""}` : "Not sent to a pharmacy"} />}
          {doc.verifyUrl && <Fact label="Verification" value={<a href={doc.verifyUrl} target="_blank" rel="noreferrer">{doc.verifyUrl.replace(/^https?:\/\//, "")}</a>} />}
          {doc.status === "void" && <Fact label="Voided" value={`${dayOnly(doc.voidedAt)} · ${doc.voidReason}`} />}
        </dl>
        {doc.overrides?.length > 0 && (
          <div className={styles.overrides}>
            <strong>
              <Icon name="shieldAlert" size={16} /> Safety overrides (audited)
            </strong>
            {doc.overrides.map((o) => (
              <p key={`${o.medication}-${o.issue}`}>
                {o.medication}: {o.issue}. Reason: “{o.reason}”
              </p>
            ))}
          </div>
        )}
        <div className={styles.sideActions}>
          <Button block variant="secondary" iconLeft="download" disabled={!pdf.blob} onClick={() => saveBlob(pdf.blob, `${doc.number}.pdf`)}>
            Download PDF
          </Button>
          {doc.type === "prescription" && live && (
            <div className={styles.pharmacyBox}>
              <SelectField id="doc-pharmacy" label="Pharmacy" showSearch={{ optionFilterProp: "label" }} placeholder={pharmacies.length ? "Choose a pharmacy" : "No partner pharmacies yet"} value={pharmacy ?? undefined} onChange={setPharmacy} options={pharmacies.map((p) => ({ value: p.id, label: `${p.name} · ${p.address}` }))} />
              <Button
                block
                variant="soft"
                disabled={!pharmacy}
                loading={busy === "pharmacy"}
                onClick={() =>
                  run("pharmacy", async () => {
                    await sendDocument(doc.id, { toPatient: false, toPharmacy: true, pharmacy });
                    message.success("Secure link sent to the pharmacy");
                    onChanged();
                  })
                }
              >
                {doc.sentToPharmacyAt ? "Send to pharmacy again" : "Send to pharmacy"}
              </Button>
            </div>
          )}
          {doc.type !== "summary" && (
            <Button block variant="secondary" iconLeft="copy" loading={busy === "dup"} onClick={() => run("dup", async () => router.push(`/doctor/documents/${(await duplicateDocument(doc.id)).id}`))}>
              Duplicate
            </Button>
          )}
          {live && doc.type !== "summary" && (
            <Button block variant="secondary" iconLeft="refresh" loading={busy === "reissue"} onClick={() => run("reissue", async () => router.push(`/doctor/documents/${(await reissueDocument(doc.id)).id}`))}>
              Reissue
            </Button>
          )}
          {doc.status !== "void" && (
            <Button block variant="destructive" onClick={() => setVoiding(true)}>
              Void
            </Button>
          )}
        </div>
      </aside>
      <VoidModal
        doc={voiding ? doc : null}
        onClose={() => setVoiding(false)}
        onConfirm={async (reason) => {
          await voidDocument(doc.id, reason);
          message.success(`${doc.number} voided`);
          setVoiding(false);
          onChanged();
        }}
      />
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}
