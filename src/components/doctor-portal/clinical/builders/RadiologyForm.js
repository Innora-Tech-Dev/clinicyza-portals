"use client";

import { BODY_REGIONS, MODALITIES, radiologyChecks } from "@/lib/documents";
import Checkbox from "@/ui-components/inputs/Checkbox";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import Toggle from "@/ui-components/inputs/Toggle";
import { errorFor } from "./fields";
import styles from "../clinical.module.css";

/** Radiology order (Doctor p.13): modality, region, question and the contrast / pregnancy / eGFR checks. */
export default function RadiologyForm({ data, set, errors, patient }) {
  const checks = data.checks ?? [];
  const toggle = (k) => set({ checks: checks.includes(k) ? checks.filter((c) => c !== k) : [...checks, k] });
  return (
    <div className={styles.formGrid}>
      <div className={styles.span2}>
        <span className={styles.label}>Modality</span>
        <Segmented block value={data.modality} onChange={(v) => set({ modality: v, contrast: ["ct", "mri"].includes(v) ? data.contrast : false })} options={MODALITIES} />
      </div>
      <SelectField id="rd-region" label="Body region" showSearch value={data.region || undefined} placeholder="Choose" onChange={(v) => set({ region: v })} options={BODY_REGIONS.map((r) => ({ value: r, label: r }))} message={errorFor(errors, "region")} status={errorFor(errors, "region") && "error"} />
      <div className={styles.inlineEnd}>{["ct", "mri"].includes(data.modality) && <Toggle id="rd-contrast" label="With contrast" checked={data.contrast} onChange={(v) => set({ contrast: v })} />}</div>
      <TextAreaField id="rd-question" label="Clinical question" rows={3} maxLength={1000} value={data.clinicalQuestion} onChange={(e) => set({ clinicalQuestion: e.target.value })} message={errorFor(errors, "clinicalQuestion")} status={errorFor(errors, "clinicalQuestion") && "error"} fieldClassName={styles.span2} />
      <fieldset className={`${styles.safetyChecks} ${styles.span2}`}>
        <legend>Safety checks</legend>
        {radiologyChecks(data, patient.gender).map((c) => (
          <Checkbox key={c.key} checked={checks.includes(c.key)} onChange={() => toggle(c.key)}>
            {c.label}
            {c.required ? " — required" : ""}
          </Checkbox>
        ))}
        {errors?.some((e) => e.field?.startsWith("checks.")) && <p className={styles.fieldError}>{errors.find((e) => e.field?.startsWith("checks.")).message}</p>}
      </fieldset>
    </div>
  );
}
