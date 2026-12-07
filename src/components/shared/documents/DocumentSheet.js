import { CERTIFICATE_PURPOSES, DOC_TYPES, LAB_PANELS, MODALITY_LABEL, REFERRAL_KINDS, URGENCY, diagnosisLabel, radiologyChecks, sickNoteWording } from "@/lib/documents";
import { formatDate } from "@/lib/format";
import styles from "./documents.module.css";

const day = (iso) => (iso ? formatDate(`${String(iso).slice(0, 10)}T12:00:00Z`) : "—");
const SEX = { female: "F", male: "M", other: "X" };

/**
 * Live A4 preview (Doctor p.11 "LIVE PREVIEW · A4 · Updates as you type"). Same layout as the PDF the server
 * signs (clinicyza-server/lib/documents/pdf.js): letterhead, patient block, body, signature, QR.
 * `hidden` = prescription item keys not shown until their safety issue is resolved.
 */
export default function DocumentSheet({ type, number, data = {}, diagnoses = [], prescriber = {}, patient = {}, signatureUrl, issuedAt, verifyUrl, hidden = [], pharmacyName }) {
  const hideDiagnosis = type === "sick_note" && data.employerSafe !== false;
  const items = (data.items ?? []).filter((i) => !hidden.includes(i.key));
  return (
    <article className={styles.sheet} aria-label={`${DOC_TYPES[type]?.label ?? "Document"} preview`}>
      <header className={styles.sheetHead}>
        <span className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            C
          </span>
          <span>
            <strong>Clinicyza</strong>
            <small>Digital Healthcare Platform</small>
          </span>
        </span>
        <span className={styles.meta}>
          <small>IT · ES · FR · DE</small>
          <small>{issuedAt ? `Issued ${formatDate(issuedAt)}` : "Draft — not issued"}</small>
          <small className={styles.number}>{number}</small>
        </span>
      </header>
      <h2 className={styles.title}>{type === "prescription" ? "Prescription" : (DOC_TYPES[type]?.label ?? "Document")}</h2>
      <dl className={styles.parties}>
        <Row label="Patient" value={patient.name} />
        <Row label="DOB" value={patient.dob ? day(patient.dob) : "—"} />
        <Row label="Sex" value={[SEX[patient.gender], data.patientWeightKg ? `${data.patientWeightKg} kg` : null].filter(Boolean).join(" · ") || "—"} />
        <Row label="ID" value={data.patientIdNumber || patient.patientNumber || "—"} />
        {data.patientAddress && <Row label="Address" value={data.patientAddress} />}
        {!hideDiagnosis && diagnoses.length > 0 && <Row wide label="Diagnosis" value={diagnoses.map(diagnosisLabel).join("; ")} />}
      </dl>

      {type === "prescription" && (
        <>
          {patient.allergies?.length > 0 && <p className={styles.allergy}>⚠ Known allergies: {patient.allergies.join(", ")}</p>}
          <table className={styles.medTable}>
            <thead>
              <tr>
                <th>Medication</th>
                <th>Dose / frequency</th>
                <th>Duration</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.key}>
                  <td>
                    <strong>{[i.name, i.strength, i.form].filter(Boolean).join(" ")}</strong>
                    {i.controlled && <small className={styles.controlled}>Controlled · quantity: {i.quantityWords || "—"} · prescriber ID {i.prescriberId || "—"}</small>}
                  </td>
                  <td>{[i.dose, i.frequency, i.route].filter(Boolean).join(" · ")}</td>
                  <td>{i.days ? `${i.days} days` : "—"}</td>
                  <td>{i.quantity || "—"}</td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={4} className={styles.muted}>
                    No medication yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {hidden.length > 0 && (
            <p className={styles.pending}>
              {hidden.length} item{hidden.length > 1 ? "s" : ""} pending safety review — not shown until resolved
            </p>
          )}
          <Block title="Instructions" text={data.instructions} />
          <Block title="Pharmacy" text={pharmacyName} />
        </>
      )}

      {type === "certificate" && (
        <>
          <dl className={styles.parties}>
            <Row wide label="Purpose" value={CERTIFICATE_PURPOSES.find((p) => p.value === data.purpose)?.label ?? "—"} />
          </dl>
          <p className={styles.body}>
            I certify that I assessed {patient.name} on {formatDate(issuedAt ?? new Date())}. In my opinion the patient is <strong>{data.verdict === "unfit" ? "NOT FIT" : "FIT"}</strong> for{" "}
            {data.activity || CERTIFICATE_PURPOSES.find((p) => p.value === data.purpose)?.label.toLowerCase() || "the activity"}
            {data.from ? ` from ${day(data.from)}${data.to ? ` to ${day(data.to)}` : ""}` : ""}.
          </p>
          <Block title="Condition summary" text={data.conditionSummary} />
          <Block title="Remarks" text={data.remarks} />
        </>
      )}

      {type === "sick_note" && (
        <>
          <p className={`${styles.body} ${styles.bodyLarge}`}>
            {sickNoteWording({ patientName: patient.name, gender: patient.gender, assessedOn: issuedAt ?? new Date(), from: data.from, to: data.to, adjustments: data.adjustments, employerSafe: data.employerSafe !== false, diagnosis: diagnoses.map((d) => d.title).join(", ") })}
          </p>
          {data.employerSafe !== false && <p className={styles.note}>Employer-safe wording: the diagnosis is not shown on this note.</p>}
        </>
      )}

      {type === "referral" && (
        <>
          <dl className={styles.parties}>
            <Row label="To" value={[data.specialty, data.recipient].filter(Boolean).join(" · ") || "—"} />
            <Row label="Urgency" value={URGENCY.find((u) => u.value === data.urgency)?.label ?? "Routine"} />
            <Row label="Type" value={REFERRAL_KINDS.find((k) => k.value === data.kind)?.label ?? "Specialist"} />
          </dl>
          <Block title="Reason for referral" text={data.reason} />
          <Block title="Relevant history · investigations" text={data.history} />
          <Block title="Current medications" text={(data.medications ?? []).join(" · ")} />
          <Block title="Letter" text={data.body} />
        </>
      )}

      {type === "lab_order" && (
        <>
          {LAB_PANELS.map((panel) => {
            const picked = panel.tests.filter(([k]) => (data.tests ?? []).includes(k));
            return picked.length ? (
              <div key={panel.group} className={styles.block}>
                <h3>{panel.group}</h3>
                <ul className={styles.ticks}>
                  {picked.map(([k, label]) => (
                    <li key={k}>☑ {label}</li>
                  ))}
                </ul>
              </div>
            ) : null;
          })}
          {!data.tests?.length && <p className={styles.muted}>No tests selected yet</p>}
          {data.fasting && <p className={styles.fasting}>Fasting required{data.fastingHours ? ` · ${data.fastingHours} h` : ""}</p>}
          <Block title="Clinical information" text={data.clinicalInfo} />
          <Block title="Preferred lab" text={data.lab} />
        </>
      )}

      {type === "radiology_order" && (
        <>
          <dl className={styles.parties}>
            <Row label="Modality" value={MODALITY_LABEL[data.modality] ?? "—"} />
            <Row label="Body region" value={data.region || "—"} />
            <Row label="Contrast" value={data.contrast ? "Yes" : "No"} />
          </dl>
          <Block title="Clinical question" text={data.clinicalQuestion} />
          <div className={styles.block}>
            <h3>Safety checks</h3>
            <ul className={styles.ticks}>
              {radiologyChecks(data, patient.gender).map((c) => (
                <li key={c.key}>
                  {(data.checks ?? []).includes(c.key) ? "☑" : "☐"} {c.label}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {type === "summary" && (
        <>
          <Block title="Plan" text={data.plan} />
          {data.followUp?.needed && <Block title="Follow-up" text={data.followUp.at ? `Follow-up on ${formatDate(data.followUp.at)}` : "A follow-up is recommended."} />}
        </>
      )}

      <footer className={styles.sheetFoot}>
        <div className={styles.signature}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the doctor's signature is a private blob URL */}
          {signatureUrl ? <img src={signatureUrl} alt={`${prescriber.name ?? "Doctor"} signature`} /> : <span className={styles.signLine} />}
          <strong>{prescriber.name}</strong>
          <small>{[prescriber.title || prescriber.specialty, prescriber.registrationNumber].filter(Boolean).join(" · ")}</small>
          {prescriber.licensingAuthority && <small>{prescriber.licensingAuthority}</small>}
        </div>
        <div className={styles.qr}>
          <span className={styles.qrBox} aria-hidden="true">
            {verifyUrl ? "QR" : ""}
          </span>
          <small>{verifyUrl ? verifyUrl.replace(/^https?:\/\//, "") : "QR code added on sending"}</small>
        </div>
      </footer>
    </article>
  );
}

function Row({ label, value, wide = false }) {
  return (
    <div className={wide ? styles.rowWide : undefined}>
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}

function Block({ title, text }) {
  if (!String(text ?? "").trim()) return null;
  return (
    <div className={styles.block}>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
