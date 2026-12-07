"use client";

import { useEffect, useRef, useState } from "react";
import { AutoComplete, Input, InputNumber, Select } from "antd";
import { FREQUENCIES, ROUTES, newKey } from "@/lib/documents";
import { pharmacyOptions, searchFormulary } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import { errorFor } from "./fields";
import styles from "../clinical.module.css";

export const blockingOf = (result) => (result?.issues ?? []).filter((i) => i.blocking);
export const overrideOk = (o) => Boolean(o?.acknowledged && String(o.reason ?? "").trim().length >= 5);

const opts = (list) => list.map((v) => ({ value: v }));

/**
 * Prescription builder body (Doctor p.11): patient details, allergy safety panel, medication rows from the
 * formulary with live safety results, instructions, pharmacy. `safety` = { [itemKey]: { issues, controlled } }.
 */
export default function PrescriptionForm({ data, set, errors, patient, safety = {}, readOnly = false }) {
  const [catalogue, setCatalogue] = useState({});
  const [searchResults, setSearchResults] = useState(null); // null = not searching → whole formulary
  const [pharmacies, setPharmacies] = useState([]);

  useEffect(() => {
    let live = true;
    searchFormulary("").then((items) => live && setCatalogue(Object.fromEntries(items.map((m) => [m.id, m]))));
    pharmacyOptions({ country: patient.country }).then((items) => live && setPharmacies(items)).catch(() => {});
    return () => {
      live = false;
    };
  }, [patient.country]);

  const searchTimer = useRef(null);
  const search = (q) => {
    clearTimeout(searchTimer.current);
    if (!q.trim()) {
      setSearchResults(null);
      return;
    }
    searchTimer.current = setTimeout(
      () =>
        searchFormulary(q).then((items) => {
          setSearchResults(items);
          setCatalogue((c) => ({ ...c, ...Object.fromEntries(items.map((m) => [m.id, m])) }));
        }),
      200,
    );
  };

  const items = data.items ?? [];
  const setItem = (key, patch) => set({ items: items.map((i) => (i.key === key ? { ...i, ...patch } : i)) });
  const addItem = () => set({ items: [...items, { key: newKey(), medication: null, name: "", strength: "", form: "", dose: "", frequency: "", route: "Oral", days: null, quantity: "", repeats: 0 }] });
  const removeItem = (key) => set({ items: items.filter((i) => i.key !== key) });
  const choose = (key, id) => {
    const m = catalogue[id];
    setItem(key, { medication: id, name: m?.name ?? "", brand: m?.brandNames?.[0] ?? "", strength: m?.strengths?.[0] ?? "", form: m?.forms?.[0] ?? "", controlled: Boolean(m?.controlled), override: undefined });
  };
  const medOptions = (current) => {
    const list = searchResults ?? Object.values(catalogue);
    const withCurrent = current && !list.some((m) => m.id === current.medication) ? [{ id: current.medication, name: current.name, brandNames: current.brand ? [current.brand] : [] }, ...list] : list;
    return withCurrent.map((m) => ({ value: m.id, label: `${m.name}${m.brandNames?.[0] ? ` · ${m.brandNames[0]}` : ""}${m.controlled ? " · Controlled" : ""}` }));
  };

  const current = patient.medications ?? [];
  return (
    <>
      <section className={styles.card} aria-labelledby="rx-patient">
        <h3 id="rx-patient" className={styles.cardTitle}>
          Patient
        </h3>
        <div className={styles.formGrid4}>
          <ReadOnly label="Name" value={patient.name} />
          <ReadOnly label="Date of birth" value={patient.dob ? new Date(patient.dob).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"} />
          <ReadOnly label="Gender" value={{ female: "Female", male: "Male", other: "Other" }[patient.gender] ?? "—"} />
          <label className={styles.field}>
            <span className={styles.label}>Weight (kg)</span>
            <InputNumber min={1} max={400} value={data.patientWeightKg} onChange={(v) => set({ patientWeightKg: v })} disabled={readOnly} style={{ width: "100%" }} aria-label="Weight (kg)" />
          </label>
          <TextField id="rx-idnum" label="ID / passport" value={data.patientIdNumber} placeholder={patient.patientNumber ?? ""} onChange={(e) => set({ patientIdNumber: e.target.value })} disabled={readOnly} />
          <TextField id="rx-address" label="Address" value={data.patientAddress} onChange={(e) => set({ patientAddress: e.target.value })} disabled={readOnly} fieldClassName={styles.span3} />
        </div>
      </section>

      <section className={`${styles.safetyPanel} ${patient.allergies?.length ? "" : styles.safetyClear}`} aria-label="Safety check">
        <Icon name={patient.allergies?.length ? "alert" : "shield"} size={24} />
        <div>
          <p className={styles.safetyTitle}>{patient.allergies?.length ? `Known allergies: ${patient.allergies.join(", ")}` : "No known allergies recorded"}</p>
          <p className={styles.safetyEyebrow}>Safety check active</p>
          <ul>
            <li>Every medication is checked against allergies and current medication{current.length ? ` (${current.join(", ")})` : ""}.</li>
            <li>Contraindicated items block sending until acknowledged with a reason.</li>
            <li>Overrides are logged in the audit trail and visible to Clinicyza clinical governance.</li>
          </ul>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="rx-meds">
        <div className={styles.cardHead}>
          <h3 id="rx-meds" className={styles.cardTitle}>
            Medications
          </h3>
          <small className={styles.muted}>Formulary · brand + generic</small>
        </div>
        <div className={styles.medScroll}>
          <div className={`${styles.medRow} ${styles.medHeader}`} aria-hidden="true">
            <span>Medication</span>
            <span>Strength</span>
            <span>Form</span>
            <span>Dose</span>
            <span>Frequency</span>
            <span>Route</span>
            <span>Days</span>
            <span>Qty</span>
            <span>Rpts</span>
            <span />
          </div>
          {items.map((item, index) => {
            const res = safety[item.key];
            const blocking = blockingOf(res);
            const warnings = (res?.issues ?? []).filter((i) => !i.blocking);
            const med = catalogue[item.medication];
            const rowErr = (f) => errorFor(errors?.filter((e) => e.field?.startsWith(`items.${index}.`)), f);
            return (
              <div key={item.key} className={`${styles.medBlock} ${blocking.length ? styles.medDanger : warnings.length ? styles.medWarn : ""}`} data-testid="med-row">
                <div className={styles.medRow}>
                  <Select
                    showSearch={{ filterOption: false, onSearch: search }}
                    placeholder="Search medication"
                    value={item.medication ?? undefined}
                    options={medOptions(item.medication ? item : null)}
                    onChange={(v) => {
                      setSearchResults(null);
                      choose(item.key, v);
                    }}
                    onBlur={() => setSearchResults(null)}
                    notFoundContent="Not in the formulary"
                    disabled={readOnly}
                    aria-label={`Medication ${index + 1}`}
                    popupMatchSelectWidth={320}
                  />
                  <AutoComplete value={item.strength} options={opts(med?.strengths ?? [])} onChange={(v) => setItem(item.key, { strength: v })} disabled={readOnly} aria-label={`${item.name || "Medication"} strength`} status={rowErr("strength") && "error"} />
                  <AutoComplete value={item.form} options={opts(med?.forms ?? [])} onChange={(v) => setItem(item.key, { form: v })} disabled={readOnly} aria-label={`${item.name || "Medication"} form`} />
                  <Input value={item.dose} onChange={(e) => setItem(item.key, { dose: e.target.value })} disabled={readOnly} aria-label={`${item.name || "Medication"} dose`} placeholder="1 tab" status={rowErr("dose") && "error"} />
                  <AutoComplete value={item.frequency} options={opts(FREQUENCIES)} onChange={(v) => setItem(item.key, { frequency: v })} disabled={readOnly} aria-label={`${item.name || "Medication"} frequency`} status={rowErr("frequency") && "error"} />
                  <AutoComplete value={item.route} options={opts(ROUTES)} onChange={(v) => setItem(item.key, { route: v })} disabled={readOnly} aria-label={`${item.name || "Medication"} route`} />
                  <InputNumber min={1} max={365} value={item.days} onChange={(v) => setItem(item.key, { days: v })} disabled={readOnly} aria-label={`${item.name || "Medication"} duration in days`} status={rowErr("days") && "error"} />
                  <Input value={item.quantity} onChange={(e) => setItem(item.key, { quantity: e.target.value })} disabled={readOnly} aria-label={`${item.name || "Medication"} quantity`} />
                  <InputNumber min={0} max={11} value={item.repeats} onChange={(v) => setItem(item.key, { repeats: v ?? 0 })} disabled={readOnly} aria-label={`${item.name || "Medication"} repeats`} />
                  {!readOnly && (
                    <button type="button" className={styles.iconBtn} onClick={() => removeItem(item.key)} aria-label={`Remove ${item.name || "medication"}`}>
                      <Icon name="x" size={16} />
                    </button>
                  )}
                </div>
                {blocking.map((issue) => (
                  <div key={issue.message} className={styles.contra} role="alert">
                    <p>
                      <Icon name="ban" size={16} strokeWidth={2.2} /> {issue.message}
                    </p>
                    <div className={styles.contraActions}>
                      <label className={styles.ack}>
                        <input type="checkbox" checked={Boolean(item.override?.acknowledged)} onChange={(e) => setItem(item.key, { override: { ...item.override, acknowledged: e.target.checked } })} disabled={readOnly} />I acknowledge the risk
                      </label>
                      <Input
                        value={item.override?.reason ?? ""}
                        onChange={(e) => setItem(item.key, { override: { ...item.override, reason: e.target.value } })}
                        placeholder="Clinical reason (required to send)"
                        aria-label={`Clinical reason to prescribe ${item.name}`}
                        disabled={readOnly}
                        status={rowErr("override") && "error"}
                      />
                      {!readOnly && (
                        <Button size="xs" variant="secondary" onClick={() => setItem(item.key, { medication: null, name: "", strength: "", form: "", override: undefined, controlled: false })}>
                          Replace with alternative
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {warnings.map((issue) => (
                  <p key={issue.message} className={styles.interaction} role="status">
                    <Icon name="alert" size={16} /> {issue.message}
                  </p>
                ))}
                {item.controlled && (
                  <div className={styles.controlledBox}>
                    <span className={styles.controlledBadge}>Controlled</span>
                    <Input value={item.quantityWords ?? ""} onChange={(e) => setItem(item.key, { quantityWords: e.target.value })} placeholder="Total quantity in words" aria-label="Total quantity in words" disabled={readOnly} status={rowErr("quantityWords") && "error"} />
                    <Input value={item.prescriberId ?? ""} onChange={(e) => setItem(item.key, { prescriberId: e.target.value })} placeholder="Prescriber ID" aria-label="Prescriber ID" disabled={readOnly} status={rowErr("prescriberId") && "error"} />
                    <small>Max 30-day supply</small>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {!items.length && <p className={styles.muted}>No medication yet.</p>}
        {errorFor(errors, "items") && !items.length && <p className={styles.fieldError}>{errorFor(errors, "items")}</p>}
        {!readOnly && (
          <Button size="sm" variant="soft" iconLeft="plus" onClick={addItem}>
            Add medication
          </Button>
        )}
      </section>

      <section className={styles.card}>
        <div className={styles.formGrid}>
          <TextAreaField id="rx-instructions" label="Instructions to patient" rows={3} maxLength={2000} value={data.instructions} onChange={(e) => set({ instructions: e.target.value })} disabled={readOnly} />
          <TextAreaField id="rx-pharmacist" label="Note to pharmacist" rows={3} maxLength={1000} value={data.pharmacistNote} onChange={(e) => set({ pharmacistNote: e.target.value })} disabled={readOnly} />
          <SelectField
            id="rx-pharmacy"
            label="Pharmacy"
            allowClear
            showSearch={{ optionFilterProp: "label" }}
            placeholder={pharmacies.length ? "Choose a pharmacy" : "No partner pharmacies in this country yet"}
            value={data.pharmacy ?? undefined}
            onChange={(v) => set({ pharmacy: v ?? null, pharmacyName: pharmacies.find((p) => p.id === v)?.name ?? "" })}
            options={pharmacies.map((p) => ({ value: p.id, label: `${p.name} · ${p.address}${p.hasEmail ? "" : " · no email"}` }))}
            message={patient.pharmacy?.id && data.pharmacy === patient.pharmacy.id ? "Pre-selected from the patient's booking" : errorFor(errors, "pharmacy")}
            status={errorFor(errors, "pharmacy") && "error"}
            disabled={readOnly}
          />
        </div>
      </section>
    </>
  );
}

function ReadOnly({ label, value }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.readOnly}>{value || "—"}</span>
    </div>
  );
}
