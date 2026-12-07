"use client";

import { useEffect, useState } from "react";
import { App, InputNumber } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { myProfile, patientPharmacies, updateMyProfile } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import TextField from "@/ui-components/inputs/TextField";
import { Day } from "@/components/doctor-portal/clinical/builders/fields";
import styles from "./hub.module.css";

/** My profile (Patient p.25, p.33): personal info, address, health information, emergency contact, pharmacy. */
export default function ProfileMain() {
  const { message } = App.useApp();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    myProfile()
      .then((x) => {
        setP(x);
        if (x.country) patientPharmacies(x.country).then((r) => setPharmacies(r ?? [])).catch(() => {});
      })
      .catch((e) => setError(e.message));
  }, []);
  if (error) return <ErrorState title="Couldn't load your profile" description={error} />;
  if (!p) return <SkeletonLines lines={8} />;
  const set = (patch) => setP((x) => ({ ...x, ...patch }));
  const save = async (key, body) => {
    setBusy(key);
    try {
      setP(await updateMyProfile(body));
      message.success("Saved");
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };
  const h = p.health;
  const setH = (patch) => set({ health: { ...h, ...patch } });
  return (
    <div className={styles.page}>
      <PageHeader title="My profile" description={`Patient ID ${p.patientNumber ?? "assigned at your first consultation"} · ${p.email}`} />
      <section className={styles.card} aria-labelledby="pi">
        <h2 id="pi" className={styles.cardTitle}>Personal information</h2>
        <div className={styles.form} style={{ marginTop: 12 }}>
          <TextField id="pf-first" label="First name" value={p.firstName} onChange={(e) => set({ firstName: e.target.value })} />
          <TextField id="pf-last" label="Last name" value={p.lastName} onChange={(e) => set({ lastName: e.target.value })} />
          <TextField id="pf-phone" label="Phone" value={p.phone} onChange={(e) => set({ phone: e.target.value })} />
          <Day id="pf-dob" label="Date of birth" value={p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : null} onChange={(v) => set({ dateOfBirth: v })} />
          <SelectField id="pf-gender" label="Gender" value={p.gender ?? undefined} onChange={(v) => set({ gender: v })} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }]} />
          <SelectField id="pf-lang" label="Preferred language" value={p.preferredLanguage} onChange={(v) => set({ preferredLanguage: v })} options={[["en", "English"], ["it", "Italiano"], ["fr", "Français"], ["es", "Español"], ["de", "Deutsch"]].map(([value, label]) => ({ value, label }))} />
          <TextField id="pf-line" label="Address" value={p.address.line} onChange={(e) => set({ address: { ...p.address, line: e.target.value } })} fieldClassName={styles.span2} />
          <TextField id="pf-city" label="City" value={p.address.city} onChange={(e) => set({ address: { ...p.address, city: e.target.value } })} />
          <TextField id="pf-post" label="Postcode" value={p.address.postcode} onChange={(e) => set({ address: { ...p.address, postcode: e.target.value } })} />
        </div>
        <div className={styles.actions}>
          <Button loading={busy === "pi"} onClick={() => save("pi", { firstName: p.firstName, lastName: p.lastName, phone: p.phone, dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : null, gender: p.gender, preferredLanguage: p.preferredLanguage, address: p.address })}>
            Save personal details
          </Button>
        </div>
      </section>

      <section id="health" className={styles.card} aria-labelledby="hi">
        <h2 id="hi" className={styles.cardTitle}>Health information</h2>
        <p className={styles.muted}>Doctors see this before every consultation, and every prescription is checked against your allergies.</p>
        <div className={styles.form} style={{ marginTop: 12 }}>
          <TagInput id="pf-allergies" label="Allergies" placeholder="e.g. Penicillin — press Enter" value={h.allergies} onChange={(v) => setH({ allergies: v })} />
          <TagInput id="pf-conditions" label="Conditions" placeholder="e.g. Asthma — press Enter" value={h.conditions} onChange={(v) => setH({ conditions: v })} />
          <TagInput id="pf-meds" label="Current medications" placeholder="e.g. Warfarin 5 mg — press Enter" value={h.medications} onChange={(v) => setH({ medications: v })} fieldClassName={styles.span2} />
          <SelectField id="pf-blood" label="Blood type" value={h.bloodType || ""} onChange={(v) => setH({ bloodType: v })} options={["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((v) => ({ value: v, label: v || "Don't know" }))} />
          <div className={styles.form} style={{ gap: 12 }}>
            <label>
              <span className={styles.muted}>Height (cm)</span>
              <InputNumber min={30} max={250} value={h.heightCm} onChange={(v) => setH({ heightCm: v })} style={{ width: "100%" }} aria-label="Height in cm" />
            </label>
            <label>
              <span className={styles.muted}>Weight (kg)</span>
              <InputNumber min={1} max={400} value={h.weightKg} onChange={(v) => setH({ weightKg: v })} style={{ width: "100%" }} aria-label="Weight in kg" />
            </label>
          </div>
          <SelectField id="pf-pharmacy" label="Preferred pharmacy" allowClear placeholder={pharmacies.length ? "Choose a pharmacy" : "No partner pharmacies in your country yet"} value={p.pharmacy?.id ?? undefined} onChange={(v) => set({ pharmacy: v ? { id: v } : null })} options={pharmacies.map((x) => ({ value: x.id, label: `${x.name} · ${x.city ?? ""}` }))} fieldClassName={styles.span2} />
        </div>
        <div className={styles.actions}>
          <Button loading={busy === "hi"} onClick={() => save("hi", { health: { allergies: h.allergies, conditions: h.conditions, medications: h.medications, bloodType: h.bloodType || "", heightCm: h.heightCm ?? null, weightKg: h.weightKg ?? null }, pharmacy: p.pharmacy?.id ?? null })}>
            Save health information
          </Button>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="ec">
        <h2 id="ec" className={styles.cardTitle}>Emergency contact</h2>
        <div className={styles.form} style={{ marginTop: 12 }}>
          <TextField id="pf-ec-name" label="Name" value={p.emergencyContact.name} onChange={(e) => set({ emergencyContact: { ...p.emergencyContact, name: e.target.value } })} />
          <TextField id="pf-ec-rel" label="Relationship" value={p.emergencyContact.relation} onChange={(e) => set({ emergencyContact: { ...p.emergencyContact, relation: e.target.value } })} />
          <TextField id="pf-ec-phone" label="Phone" value={p.emergencyContact.phone} onChange={(e) => set({ emergencyContact: { ...p.emergencyContact, phone: e.target.value } })} />
        </div>
        <div className={styles.actions}>
          <Button loading={busy === "ec"} onClick={() => save("ec", { emergencyContact: p.emergencyContact })}>
            Save emergency contact
          </Button>
        </div>
      </section>
    </div>
  );
}
