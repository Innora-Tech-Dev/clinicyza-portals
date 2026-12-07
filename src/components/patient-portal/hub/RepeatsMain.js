"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { createRepeat, myRepeats, patientPharmacies, repeatOptions } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Checkbox from "@/ui-components/inputs/Checkbox";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import styles from "./hub.module.css";

const FLOW = [
  ["submitted", "Submitted"],
  ["reviewing", "Doctor reviewing"],
  ["approved", "Approved"],
  ["sent_to_pharmacy", "Sent to pharmacy"],
];

/** Repeat prescriptions (Patient p.27): request + status tracker. */
export default function RepeatsMain() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const load = useCallback(() => myRepeats().then(setItems).catch((e) => setError(e.message)), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  return (
    <div className={styles.page}>
      <PageHeader title="Repeat prescriptions" description="Ask your doctor to repeat a medicine you were prescribed. No charge for now." actions={<Button iconLeft="plus" onClick={() => setOpen(true)}>New request</Button>} />
      {error ? (
        <ErrorState title="Couldn't load your requests" description={error} />
      ) : !items ? (
        <SkeletonLines lines={4} />
      ) : !items.length ? (
        <EmptyState icon="repeat" title="No requests yet" description="Choose medicines from your past prescriptions and your doctor reviews them, usually within 24 hours." action={<Button onClick={() => setOpen(true)}>Request a repeat</Button>} />
      ) : (
        items.map((r) => {
          const idx = FLOW.findIndex(([k]) => k === r.status);
          return (
            <section key={r.id} className={styles.card} data-testid="repeat-card">
              <div className={styles.cardHead}>
                <div>
                  <p className={styles.eyebrow}>
                    {r.number} · {dayOnly(r.createdAt)}
                  </p>
                  <h2 className={styles.cardTitle}>{r.items.map((i) => i.name).join(" · ")}</h2>
                  <p className={styles.muted}>{r.doctor ? `Reviewed by ${r.doctor}` : "Waiting for a doctor to be assigned"}</p>
                </div>
              </div>
              <div className={styles.tracker} aria-label="Status">
                {r.status === "declined" ? (
                  <span className={`${styles.trackStep} ${styles.trackBad}`}>{r.declineKind === "consultation" ? "Consultation needed" : "Declined"}</span>
                ) : (
                  FLOW.map(([k, label], i) => (
                    <span key={k} className={`${styles.trackStep} ${i <= idx ? styles.trackOn : ""}`}>
                      {label}
                    </span>
                  ))
                )}
              </div>
              {r.decisionNote && <p className={styles.note}>Doctor&apos;s note: {r.decisionNote}</p>}
              {r.status === "declined" && (
                <div className={styles.actions}>
                  <Button size="sm" href="/patient/book">
                    Book a consultation
                  </Button>
                </div>
              )}
              {r.prescription && (
                <div className={styles.actions}>
                  <Button size="sm" variant="secondary" href="/patient/prescriptions">
                    View prescription
                  </Button>
                </div>
              )}
            </section>
          );
        })
      )}
      {open && <RequestModal onClose={() => setOpen(false)} onDone={() => (setOpen(false), load())} />}
    </div>
  );
}

function RequestModal({ onClose, onDone }) {
  const { message } = App.useApp();
  const [opts, setOpts] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const [answers, setAnswers] = useState({ stillTaking: true, sideEffects: "", changes: "" });
  const [pharmacy, setPharmacy] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    repeatOptions().then((o) => {
      setOpts(o);
      setPharmacy(o.pharmacy);
      if (o.country) patientPharmacies(o.country).then((p) => setPharmacies(p ?? [])).catch(() => {});
    });
  }, []);
  const submit = async () => {
    setBusy(true);
    try {
      const r = await createRepeat({ items: picked, answers, pharmacy });
      message.success(`${r.number} sent to ${r.doctor ?? "our care team"}`);
      onDone();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  const titles = ["Choose medicines", "A few questions", "Pharmacy", "Confirm"];
  return (
    <Modal open onCancel={onClose} title={`Repeat prescription · ${titles[step]}`} footer={null} width={560} centered>
      {!opts ? (
        <SkeletonLines lines={4} />
      ) : (
        <div className={styles.page} style={{ gap: 12, marginTop: 12 }}>
          {step === 0 &&
            (opts.items.length ? (
              opts.items.map((i) => (
                <label key={i.key} className={`${styles.choice} ${i.eligible ? "" : styles.choiceOff}`}>
                  <Checkbox disabled={!i.eligible} checked={picked.includes(i.key)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, i.key] : p.filter((x) => x !== i.key)))} />
                  <span>
                    <strong>{i.name}</strong>
                    <br />
                    <small className={styles.muted}>{i.eligible ? `${i.how} · ${i.prescription} · ${dayOnly(i.sentAt)}` : i.reason}</small>
                  </span>
                </label>
              ))
            ) : (
              <p className={styles.muted}>You have no past prescriptions from Clinicyza doctors yet.</p>
            ))}
          {step === 1 && (
            <>
              <span>Are you still taking these medicines as prescribed?</span>
              <Segmented value={answers.stillTaking ? "yes" : "no"} onChange={(v) => setAnswers((a) => ({ ...a, stillTaking: v === "yes" }))} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
              <TextAreaField id="rr-side" label="Any side effects? (optional)" rows={2} maxLength={500} value={answers.sideEffects} onChange={(e) => setAnswers((a) => ({ ...a, sideEffects: e.target.value }))} />
              <TextAreaField id="rr-changes" label="Any changes in your health or other medicines? (optional)" rows={2} maxLength={500} value={answers.changes} onChange={(e) => setAnswers((a) => ({ ...a, changes: e.target.value }))} />
            </>
          )}
          {step === 2 && (
            <SelectField id="rr-pharmacy" label="Pharmacy" allowClear placeholder={pharmacies.length ? "Choose a pharmacy" : "No partner pharmacies yet — you'll get the PDF in your account"} value={pharmacy ?? undefined} onChange={(v) => setPharmacy(v ?? null)} options={pharmacies.map((p) => ({ value: p.id, label: `${p.name} · ${p.city ?? p.address ?? ""}` }))} />
          )}
          {step === 3 && (
            <dl className={styles.facts}>
              <div className={styles.span2}>
                <dt>Medicines</dt>
                <dd>{picked.map((k) => opts.items.find((i) => i.key === k)?.name).join(", ")}</dd>
              </div>
              <div>
                <dt>Pharmacy</dt>
                <dd>{pharmacies.find((p) => p.id === pharmacy)?.name ?? "PDF in your account"}</dd>
              </div>
              <div>
                <dt>Fee</dt>
                <dd>{opts.fee.label}</dd>
              </div>
            </dl>
          )}
          <div className={styles.actions}>
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step < 3 ? (
              <Button disabled={step === 0 && !picked.length} onClick={() => setStep(step + 1)}>
                Continue
              </Button>
            ) : (
              <Button loading={busy} onClick={submit}>
                Send request
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
