"use client";

import { CERTIFICATE_PURPOSES } from "@/lib/documents";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import { Day, errorFor } from "./fields";
import styles from "../clinical.module.css";

/** Medical certificate (Doctor p.13 "VARIANT · MEDICAL CERTIFICATE"). */
export default function CertificateForm({ data, set, errors }) {
  return (
    <div className={styles.formGrid}>
      <SelectField id="mc-purpose" label="Purpose" value={data.purpose} onChange={(v) => set({ purpose: v })} options={CERTIFICATE_PURPOSES} message={errorFor(errors, "purpose")} status={errorFor(errors, "purpose") && "error"} fieldClassName={styles.span2} />
      <TextAreaField id="mc-summary" label="Condition summary" rows={3} maxLength={1000} value={data.conditionSummary} onChange={(e) => set({ conditionSummary: e.target.value })} fieldClassName={styles.span2} />
      <div className={styles.span2}>
        <span className={styles.label}>Patient is</span>
        <Segmented block value={data.verdict} onChange={(v) => set({ verdict: v })} options={[{ value: "fit", label: "Fit for" }, { value: "unfit", label: "Unfit for" }]} />
      </div>
      <TextField id="mc-activity" label="Activity" placeholder="e.g. Air travel and work abroad" value={data.activity} onChange={(e) => set({ activity: e.target.value })} fieldClassName={styles.span2} />
      <Day id="mc-from" label="From" value={data.from} onChange={(v) => set({ from: v })} />
      <Day id="mc-to" label="To" value={data.to} onChange={(v) => set({ to: v })} message={errorFor(errors, "to")} status={errorFor(errors, "to") && "error"} />
      <TextAreaField id="mc-remarks" label="Remarks" rows={2} maxLength={1000} value={data.remarks} onChange={(e) => set({ remarks: e.target.value })} fieldClassName={styles.span2} />
    </div>
  );
}
