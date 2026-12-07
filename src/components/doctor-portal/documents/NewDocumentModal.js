"use client";

import { useEffect, useState } from "react";
import { Modal } from "antd";
import { useRouter } from "next/navigation";
import { DOC_TYPES } from "@/lib/documents";
import { myPatients, patientProfile } from "@/services/clinical";
import { dayOnly } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import SelectField from "@/ui-components/inputs/SelectField";
import styles from "./documents.module.css";

/** "New prescription / certificate / …": choose one of your patients (and optionally an appointment). */
export default function NewDocumentModal({ type, open, onClose, patientId: fixedPatient = null }) {
  const router = useRouter();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [patient, setPatient] = useState(fixedPatient);
  const [appointments, setAppointments] = useState([]);
  const [appointment, setAppointment] = useState(null);

  useEffect(() => {
    if (!open || fixedPatient) return undefined;
    const t = setTimeout(() => myPatients({ search }).then((d) => setPatients(d.items)).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [open, search, fixedPatient]);
  useEffect(() => {
    if (!patient) return undefined;
    let live = true;
    patientProfile(patient)
      .then((p) => live && setAppointments(p.appointments.filter((a) => a.status !== "CANCELLED_BY_PATIENT")))
      .catch(() => live && setAppointments([]));
    return () => {
      live = false;
    };
  }, [patient]);

  const go = () => {
    const q = new URLSearchParams({ type, patient, ...(appointment && { appointment }) });
    router.push(`/doctor/documents/new?${q}`);
  };
  return (
    <Modal open={open} onCancel={onClose} title={DOC_TYPES[type]?.newLabel ?? "New document"} footer={null} centered width={480} destroyOnHidden>
      <div className={styles.modalStack}>
        {!fixedPatient && (
          <SelectField
            id="new-doc-patient"
            label="Patient"
            showSearch={{ filterOption: false, onSearch: setSearch }}
            placeholder="Search your patients"
            value={patient ?? undefined}
            onChange={(v) => {
              setPatient(v);
              setAppointment(null);
            }}
            options={patients.map((p) => ({ value: p.id, label: `${p.name}${p.patientNumber ? ` · ${p.patientNumber}` : ""}` }))}
            message="Only patients you've had an appointment with."
          />
        )}
        <SelectField
          id="new-doc-appt"
          label="Link appointment (optional)"
          allowClear
          disabled={!patient}
          placeholder="Not linked"
          value={appointment ?? undefined}
          onChange={(v) => setAppointment(v ?? null)}
          options={appointments.map((a) => ({ value: a.id, label: `${a.number} · ${dayOnly(a.startsAt)} · ${a.service}` }))}
        />
      </div>
      <div className={styles.modalActions}>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!patient} onClick={go}>
          Continue
        </Button>
      </div>
    </Modal>
  );
}
