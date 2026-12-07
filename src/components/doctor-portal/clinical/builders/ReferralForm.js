"use client";

import { REFERRAL_KINDS, REFERRAL_SPECIALTIES, URGENCY } from "@/lib/documents";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import { errorFor } from "./fields";
import styles from "../clinical.module.css";

/** Referral letter (Doctor p.13): current medications are pulled from the patient's record. */
export default function ReferralForm({ data, set, errors, patient }) {
  const pulled = patient.medications ?? [];
  return (
    <div className={styles.formGrid}>
      <SelectField id="rl-specialty" label="Specialty" showSearch value={data.specialty || undefined} placeholder="Choose" onChange={(v) => set({ specialty: v })} options={REFERRAL_SPECIALTIES.map((s) => ({ value: s, label: s }))} message={errorFor(errors, "specialty")} status={errorFor(errors, "specialty") && "error"} />
      <TextField id="rl-recipient" label="Clinician / hospital" placeholder="e.g. Hospital Clínico, Madrid" value={data.recipient} onChange={(e) => set({ recipient: e.target.value })} />
      <SelectField id="rl-kind" label="Referral type" value={data.kind} onChange={(v) => set({ kind: v })} options={REFERRAL_KINDS} />
      <div>
        <span className={styles.label}>Urgency</span>
        <Segmented block value={data.urgency} onChange={(v) => set({ urgency: v })} options={URGENCY} />
      </div>
      <TextField id="rl-reason" label="Reason" value={data.reason} onChange={(e) => set({ reason: e.target.value })} message={errorFor(errors, "reason")} status={errorFor(errors, "reason") && "error"} fieldClassName={styles.span2} />
      <TextAreaField id="rl-history" label="Relevant history · investigations" rows={3} maxLength={3000} value={data.history} onChange={(e) => set({ history: e.target.value })} fieldClassName={styles.span2} />
      <div className={styles.span2}>
        <span className={styles.label}>Current medications · auto-pulled</span>
        {pulled.length ? (
          <ul className={styles.pills}>
            {pulled.map((m) => {
              const on = (data.medications ?? []).includes(m);
              return (
                <li key={m}>
                  <button type="button" aria-pressed={on} className={on ? styles.pillOn : styles.pillOff} onClick={() => set({ medications: on ? data.medications.filter((x) => x !== m) : [...(data.medications ?? []), m] })}>
                    {m}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.muted}>No current medications on record.</p>
        )}
      </div>
      <TextAreaField id="rl-body" label="Letter body" rows={5} maxLength={5000} placeholder={`Dear colleague, I would be grateful if you could assess ${patient.name}${patient.age != null ? `, ${patient.age}` : ""}, regarding…`} value={data.body} onChange={(e) => set({ body: e.target.value })} fieldClassName={styles.span2} />
    </div>
  );
}
