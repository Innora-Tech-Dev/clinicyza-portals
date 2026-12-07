"use client";

import { sickNoteWording } from "@/lib/documents";
import Checkbox from "@/ui-components/inputs/Checkbox";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import { Day, errorFor } from "./fields";
import styles from "../clinical.module.css";

/** Medical leave / sick note (Doctor p.13): employer-safe wording hides the diagnosis. */
export default function SickNoteForm({ data, set, errors, patient, diagnoses }) {
  const adj = data.adjustments ?? {};
  const setAdj = (patch) => set({ adjustments: { ...adj, ...patch } });
  return (
    <div className={styles.formGrid}>
      <Day id="sn-from" label="Unfit for work from" value={data.from} onChange={(v) => set({ from: v })} message={errorFor(errors, "from")} status={errorFor(errors, "from") && "error"} />
      <Day id="sn-to" label="to" value={data.to} onChange={(v) => set({ to: v })} message={errorFor(errors, "to")} status={errorFor(errors, "to") && "error"} />
      <fieldset className={`${styles.fieldset} ${styles.span2}`}>
        <legend>May be fit with adjustments</legend>
        <Checkbox checked={adj.reducedHours} onChange={(e) => setAdj({ reducedHours: e.target.checked })}>
          Reduced hours
        </Checkbox>
        <Checkbox checked={adj.alteredDuties} onChange={(e) => setAdj({ alteredDuties: e.target.checked })}>
          Altered duties
        </Checkbox>
        {adj.alteredDuties && <TextField id="sn-duties" label="Which duties" placeholder="e.g. no lifting over 5 kg" value={adj.alteredDutiesText} onChange={(e) => setAdj({ alteredDutiesText: e.target.value })} />}
        <Checkbox checked={adj.workplaceAdaptations} onChange={(e) => setAdj({ workplaceAdaptations: e.target.checked })}>
          Workplace adaptations
        </Checkbox>
      </fieldset>
      <div className={`${styles.toggleCard} ${styles.span2}`}>
        <Toggle id="sn-safe" label="Employer-safe wording" checked={data.employerSafe !== false} onChange={(v) => set({ employerSafe: v })} />
        <small>Hides the diagnosis. The employer sees “a medical condition” only.</small>
      </div>
      <div className={styles.span2}>
        <span className={styles.label}>Wording preview</span>
        <p className={styles.wording}>{sickNoteWording({ patientName: patient.name, gender: patient.gender, assessedOn: new Date(), from: data.from, to: data.to, adjustments: adj, employerSafe: data.employerSafe !== false, diagnosis: diagnoses.map((d) => d.title).join(", ") })}</p>
      </div>
    </div>
  );
}
