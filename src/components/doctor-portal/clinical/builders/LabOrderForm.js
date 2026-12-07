"use client";

import { InputNumber } from "antd";
import { LAB_PANELS } from "@/lib/documents";
import Checkbox from "@/ui-components/inputs/Checkbox";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import { errorFor } from "./fields";
import styles from "../clinical.module.css";

/** Lab order (Doctor p.13): panels of tests, clinical information, fasting, preferred lab. */
export default function LabOrderForm({ data, set, errors }) {
  const tests = data.tests ?? [];
  const toggle = (k) => set({ tests: tests.includes(k) ? tests.filter((t) => t !== k) : [...tests, k] });
  return (
    <div className={styles.formGrid}>
      {LAB_PANELS.map((panel) => (
        <fieldset key={panel.group} className={styles.fieldset}>
          <legend>{panel.group}</legend>
          {panel.tests.map(([k, label]) => (
            <Checkbox key={k} checked={tests.includes(k)} onChange={() => toggle(k)}>
              {label}
            </Checkbox>
          ))}
        </fieldset>
      ))}
      {errorFor(errors, "tests") && <p className={`${styles.fieldError} ${styles.span2}`}>{errorFor(errors, "tests")}</p>}
      <TextAreaField id="lb-info" label="Clinical information" rows={2} maxLength={1000} value={data.clinicalInfo} onChange={(e) => set({ clinicalInfo: e.target.value })} fieldClassName={styles.span2} />
      <div className={`${styles.inline} ${styles.span2}`}>
        <Toggle id="lb-fasting" label="Fasting required" checked={data.fasting} onChange={(v) => set({ fasting: v, fastingHours: v ? (data.fastingHours ?? 10) : null })} />
        {data.fasting && (
          <label className={styles.inline}>
            <InputNumber min={0} max={24} value={data.fastingHours} onChange={(v) => set({ fastingHours: v })} aria-label="Fasting hours" style={{ width: 80 }} /> hours
          </label>
        )}
      </div>
      <TextField id="lb-lab" label="Preferred lab" placeholder="e.g. Synlab · Calle de Alcalá 120, Madrid" value={data.lab} onChange={(e) => set({ lab: e.target.value })} fieldClassName={styles.span2} />
      <p className={`${styles.muted} ${styles.span2}`}>
        {tests.length} test{tests.length === 1 ? "" : "s"} selected
      </p>
    </div>
  );
}
