"use client";

import { useEffect, useState } from "react";
import { App, Progress } from "antd";
import { useRouter } from "next/navigation";
import { euro } from "@/lib/appointments";
import { myProfile, patientPharmacies, quickService, submitQuick, uploadQuickFile } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Checkbox from "@/ui-components/inputs/Checkbox";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import FileDropzone from "@/ui-components/upload/FileDropzone";
import styles from "../hub/hub.module.css";

/** Quick-service flow (Patient p.23): intro → one question per screen → pharmacy → confirm. */
export default function QuickFlowMain({ slug }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [svc, setSvc] = useState(null);
  const [error, setError] = useState(null);
  const [country, setCountry] = useState("IT");
  const [step, setStep] = useState(-1); // -1 intro · 0..n-1 questions · n pharmacy · n+1 confirm
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({}); // key → {id,name}
  const [pharmacies, setPharmacies] = useState([]);
  const [pharmacy, setPharmacy] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    myProfile()
      .then((p) => {
        const c = p.country || "IT";
        setCountry(c);
        setPharmacy(p.pharmacy?.id ?? null);
        patientPharmacies(c).then((x) => setPharmacies(x ?? [])).catch(() => {});
        return quickService(slug, c);
      })
      .then(setSvc)
      .catch((e) => setError(e.message));
  }, [slug]);
  if (error) return <ErrorState title="Quick service unavailable" description={error} />;
  if (!svc) return <SkeletonLines lines={6} />;
  const qs = svc.questions;
  const n = qs.length;
  const q = qs[step];
  const answered = (x) => {
    const v = x.type === "file" ? files[x.key] : answers[x.key];
    return !x.required || (Array.isArray(v) ? v.length > 0 : v != null && v !== "");
  };
  const submit = async () => {
    setBusy(true);
    try {
      const all = { ...answers, ...Object.fromEntries(Object.entries(files).map(([k, f]) => [k, f.name])) };
      const r = await submitQuick({ service: svc.id, country, answers: all, files: Object.values(files).map((f) => f.id), pharmacy });
      message.success(`${r.number} sent — a doctor will reply within ${svc.slaHours} h`);
      router.push("/patient/quick-services");
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={styles.page} style={{ maxWidth: 640, margin: "0 auto" }}>
      <Progress percent={Math.round(((step + 1) / (n + 2)) * 100)} showInfo={false} strokeColor="var(--color-violet)" aria-label="Progress" />
      <section className={styles.card}>
        {step === -1 && (
          <>
            <p className={styles.eyebrow}>{svc.category}</p>
            <h1 className={styles.cardTitle} style={{ fontSize: 24 }}>{svc.name}</h1>
            <p style={{ margin: "12px 0" }}>{svc.summary}</p>
            <p className={styles.note}><strong>Who it&apos;s for:</strong> {svc.eligibility}</p>
            <p className={styles.muted} style={{ marginTop: 12 }}>{euro(svc.price)} · a doctor replies within {svc.slaHours} hours. No charge for now — payments aren&apos;t switched on yet. If the doctor declines, you&apos;re refunded.</p>
            <p className={styles.muted}>Not for emergencies — call 112.</p>
          </>
        )}
        {q && (
          <>
            <p className={styles.eyebrow}>Question {step + 1} of {n}</p>
            <h2 className={styles.cardTitle} style={{ fontSize: 20 }}>{q.label}</h2>
            {q.help && <p className={styles.muted}>{q.help}</p>}
            <div className={styles.page} style={{ gap: 10, marginTop: 16 }}>
              {q.type === "text" && <TextAreaField id={`q-${q.key}`} aria-label={q.label} rows={4} maxLength={1000} value={answers[q.key] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))} />}
              {(q.type === "single" || q.type === "yesno") &&
                (q.type === "yesno" ? ["yes", "no"] : q.options).map((o) => (
                  <label key={o} className={styles.choice}>
                    <input type="radio" name={q.key} checked={answers[q.key] === o} onChange={() => setAnswers((a) => ({ ...a, [q.key]: o }))} /> {q.type === "yesno" ? (o === "yes" ? "Yes" : "No") : o}
                  </label>
                ))}
              {q.type === "multi" &&
                q.options.map((o) => (
                  <label key={o} className={styles.choice}>
                    <Checkbox checked={(answers[q.key] ?? []).includes(o)} onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.checked ? [...(a[q.key] ?? []), o] : (a[q.key] ?? []).filter((x) => x !== o) }))} /> {o}
                  </label>
                ))}
              {q.type === "file" && (
                <FileDropzone
                  accept=".jpg,.jpeg,.png,.pdf"
                  maxSizeMb={4}
                  multiple={false}
                  files={files[q.key] ? [{ name: files[q.key].name, done: true }] : []}
                  onFiles={async (fs) => {
                    if (!fs[0]) return;
                    try {
                      const f = await uploadQuickFile(fs[0]);
                      setFiles((x) => ({ ...x, [q.key]: f }));
                    } catch (e) {
                      message.error(e.message);
                    }
                  }}
                />
              )}
            </div>
          </>
        )}
        {step === n && (
          <>
            <h2 className={styles.cardTitle} style={{ fontSize: 20 }}>Where should your prescription go?</h2>
            <SelectField id="q-pharmacy" aria-label="Pharmacy" allowClear placeholder={pharmacies.length ? "Choose a pharmacy" : "No partner pharmacies yet — the PDF is in your account"} value={pharmacy ?? undefined} onChange={(v) => setPharmacy(v ?? null)} options={pharmacies.map((x) => ({ value: x.id, label: `${x.name} · ${x.city ?? ""}` }))} />
          </>
        )}
        {step === n + 1 && (
          <>
            <h2 className={styles.cardTitle} style={{ fontSize: 20 }}>Check and send</h2>
            <ul className={styles.list} style={{ marginTop: 12 }}>
              {qs.map((x) => (
                <li key={x.key} className={styles.row}>
                  <span className={styles.grow}>
                    <small>{x.label}</small>
                    <strong>{x.type === "file" ? files[x.key]?.name ?? "—" : Array.isArray(answers[x.key]) ? answers[x.key].join(", ") : answers[x.key] || "—"}</strong>
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.muted} style={{ marginTop: 12 }}>{euro(svc.price)} — no charge for now.</p>
          </>
        )}
        <div className={styles.actions}>
          {step > -1 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < n + 1 ? (
            <Button disabled={q ? !answered(q) : false} onClick={() => setStep(step + 1)}>{step === -1 ? "Start" : "Continue"}</Button>
          ) : (
            <Button loading={busy} onClick={submit}>Send to a doctor</Button>
          )}
        </div>
      </section>
    </div>
  );
}
