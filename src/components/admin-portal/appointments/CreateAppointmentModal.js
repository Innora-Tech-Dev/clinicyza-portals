"use client";

import { useEffect, useState } from "react";
import { App, Input, Modal, Select } from "antd";
import SlotChooser from "@/components/shared/appointments/SlotChooser";
import { listServices } from "@/services/admin";
import { createAppointment, patientOptions } from "@/services/appointments";
import { euro, viewerZone, whenWithZone } from "@/lib/appointments";
import SelectField from "@/ui-components/inputs/SelectField";
import Toggle from "@/ui-components/inputs/Toggle";
import { countryName } from "../catalogue/catalogueOptions";
import styles from "./appointments.module.css";

/**
 * "Create appointment" (Admin p.12): patient, service, country, doctor, slot, no-charge toggle.
 * Confirmed straight away; the patient gets the confirmation email with the calendar file.
 */
export default function CreateAppointmentModal({ open, onClose, onCreated }) {
  const { message } = App.useApp();
  const [services, setServices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ patient: null, service: null, country: null, doctor: null, slot: null, noCharge: false, reason: "", notify: true });
  const [busy, setBusy] = useState(false);
  const tz = viewerZone();

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    listServices()
      .then((s) => !cancelled && setServices(s.filter((x) => x.active)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    const t = setTimeout(() => patientOptions(search).then((p) => !cancelled && setPatients(p)).catch(() => {}), 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, search]);

  const service = services.find((s) => s.id === form.service);
  const price = service?.prices.find((p) => p.country === form.country);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const patient = patients.find((p) => p.id === form.patient);
  const countries = service?.prices.map((p) => p.country) ?? [];

  const submit = async () => {
    setBusy(true);
    try {
      const appt = await createAppointment({ patient: form.patient, service: form.service, country: form.country, doctor: form.slot.doctorId, start: form.slot.start, timezone: tz, noCharge: form.noCharge, reason: form.reason.trim() || undefined, notify: form.notify });
      message.success(`${appt.number} created`);
      setForm({ patient: null, service: null, country: null, doctor: null, slot: null, noCharge: false, reason: "", notify: true });
      onCreated(appt);
    } catch (e) {
      message.error(e.code === "SLOT_TAKEN" ? "That time was just taken — choose another." : e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} title="Create appointment" okText="Create appointment" onOk={submit} okButtonProps={{ disabled: !form.patient || !form.slot, loading: busy }} width={640} centered destroyOnHidden>
      <div className={styles.form}>
        <div>
          <label className={styles.label} htmlFor="ca-patient">Patient</label>
          <Select
            id="ca-patient"
            showSearch
            filterOption={false}
            onSearch={setSearch}
            value={form.patient}
            onChange={(v) => set({ patient: v, country: form.country ?? patients.find((p) => p.id === v)?.country ?? null })}
            placeholder="Search by name or email"
            style={{ width: "100%" }}
            options={patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.email}` }))}
            notFoundContent="No patients match"
          />
        </div>
        <div className={styles.pair}>
          <SelectField id="ca-service" label="Service" value={form.service} onChange={(v) => { const s = services.find((x) => x.id === v); set({ service: v, doctor: null, slot: null, country: s?.prices.some((p) => p.country === form.country) ? form.country : s?.prices[0]?.country ?? null }); }} options={services.map((s) => ({ value: s.id, label: `${s.name} · ${s.duration} min` }))} placeholder="Choose a service" showSearch />
          <SelectField id="ca-country" label="Country" value={form.country} onChange={(v) => set({ country: v, slot: null })} options={countries.map((c) => ({ value: c, label: `${countryName(c)} · ${euro(service.prices.find((p) => p.country === c).amount)}` }))} placeholder="Country" disabled={!service} />
        </div>
        <SelectField id="ca-doctor" label="Doctor" value={form.doctor} onChange={(v) => set({ doctor: v, slot: null })} options={(service?.doctors ?? []).map((d) => ({ value: d.id, label: d.name }))} placeholder={service?.doctors.length ? "Choose a doctor" : "No doctors offer this service"} disabled={!service} />
        <div>
          <p className={styles.label}>Time</p>
          {form.doctor && form.country ? <SlotChooser service={form.service} country={form.country} doctor={form.doctor} timezone={tz} value={form.slot} onChange={(slot) => set({ slot })} /> : <p className={styles.muted}>Choose the service, country and doctor to see free times.</p>}
        </div>
        <div>
          <label className={styles.label} htmlFor="ca-reason">Reason (optional, visible to the doctor)</label>
          <Input.TextArea id="ca-reason" rows={2} maxLength={1000} value={form.reason} onChange={(e) => set({ reason: e.target.value })} />
        </div>
        <div className={styles.toggles}>
          <Toggle id="ca-nocharge" checked={form.noCharge} onChange={(v) => set({ noCharge: v })} label="No charge — the patient isn't charged (e.g. goodwill rebooking)" />
          <Toggle id="ca-notify" checked={form.notify} onChange={(v) => set({ notify: v })} label="Email the patient and doctor" />
        </div>
        {form.slot && patient && (
          <p className={styles.summary} role="status">
            {patient.name} · {service?.name} · {whenWithZone(form.slot.start, tz)} · {form.noCharge ? "No charge" : price ? `${euro(price.amount)} · not charged (payments off)` : ""}
          </p>
        )}
      </div>
    </Modal>
  );
}
