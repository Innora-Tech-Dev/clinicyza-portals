"use client";

import { useState } from "react";
import { AllergyAlert, ContraindicationAlert, InteractionWarning, isResolved } from "@/ui-components/clinical/ClinicalAlerts";
import { AvailabilityRangeRow, DaySlotChips } from "@/ui-components/clinical/Availability";
import ConsultationCard from "@/ui-components/clinical/ConsultationCard";
import DocumentPreview from "@/ui-components/clinical/DocumentPreview";
import MedicationRow from "@/ui-components/clinical/MedicationRow";
import PatientIdentityStrip from "@/ui-components/clinical/PatientIdentityStrip";
import SignaturePad from "@/ui-components/clinical/SignaturePad";
import UpcomingSessionToast from "@/ui-components/clinical/UpcomingSessionToast";
import VideoTile from "@/ui-components/clinical/VideoTile";
import Button from "@/ui-components/buttons/Button";
import { DOCTOR, PATIENT } from "../sampleData";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

export default function Doctor() {
  const [override, setOverride] = useState({ acknowledged: false, reason: "" });
  const [day, setDay] = useState("15");
  const [ranges, setRanges] = useState([{ from: "09:00", to: "13:00" }, { from: "15:00", to: "18:30" }]);
  const [meds, setMeds] = useState([
    { name: "Ibuprofen", brand: "Brufen · generic", strength: "400 mg", form: "Tablet", dose: "1 tab", frequency: "3× daily", route: "Oral", duration: "5 days", quantity: "15", repeats: "0" },
    { name: "Tramadol", controlled: true, strength: "50 mg", form: "Capsule", dose: "1 cap", frequency: "Up to 4× daily", route: "Oral", duration: "3 days", quantity: "12", repeats: "0" },
  ]);
  const [signature, setSignature] = useState(null);

  return (
    <Section id="doctor" title="Doctor-specific components" refs="Doctor p.1, p.4">
      <Demo label="Patient identity strip · compact" wide>
        <PatientIdentityStrip patient={PATIENT} />
        <PatientIdentityStrip patient={PATIENT} compact />
      </Demo>
      <Demo label="Allergy alert banner">
        <AllergyAlert allergies={["Penicillin"]} detail="Reported 30 Oct by patient · Reaction: hives, swelling. Safety check is active on every prescription." />
        <AllergyAlert allergies={[]} />
      </Demo>
      <Demo label="Drug interaction alerts — send stays blocked until acknowledged with a reason">
        <ContraindicationAlert title="patient allergic to Penicillin" value={override} onChange={setOverride} />
        <InteractionWarning>Interaction with current medication: Warfarin — monitor INR</InteractionWarning>
        <Button size="sm" disabled={!isResolved(override)}>Send to patient</Button>
      </Demo>
      <Demo label="Medication row editor" wide>
        <MedicationRow med={meds[0]} showHeader onChange={(m) => setMeds([m, meds[1]])} />
        <MedicationRow med={meds[1]} onChange={(m) => setMeds([meds[0], m])} />
        <p className={styles.note}>Controlled extra fields: total quantity in words · prescriber ID · max 30-day supply</p>
      </Demo>
      <Demo label="Signature pad">
        <SignaturePad savedAt={signature ? "just now" : undefined} onSave={setSignature} />
      </Demo>
      <Demo label="Video call tile">
        <VideoTile remoteName="Laura Conti" elapsed="12:41" />
      </Demo>
      <Demo label="A4 document preview">
        <DocumentPreview type="Prescription" number="RX-88213" doctor={DOCTOR} patient={PATIENT} date="30 Oct 2026" signature={signature} verifyCode="RX88213">
          <p><strong>Hydrocortisone 1% cream</strong> — apply a thin layer twice daily for 7 days.</p>
        </DocumentPreview>
      </Demo>
      <Demo label="Appointment card · compact / expanded">
        <ConsultationCard appt={{ time: "10:30", patient: "Laura Conti", mode: "Online consultation · Video", status: "active" }} />
        <ConsultationCard
          expanded
          appt={{
            patient: "Javier Ruiz",
            age: 52,
            sex: "M",
            id: "APT-20483",
            window: "11:15–11:30 CET",
            patientLocal: "Madrid 11:15",
            reason: "Blood pressure review — home readings around 150/95 for a week.",
            tags: ["Hypertension", "On Ramipril 5 mg"],
            paid: "€39",
          }}
        />
      </Demo>
      <Demo label="Day-slot chips · availability range editor · upcoming-session toast">
        <DaySlotChips
          value={day}
          onChange={setDay}
          days={[
            { key: "13", weekday: "Wed", day: 13, note: "4 booked" },
            { key: "14", weekday: "Thu", day: 14, note: "6 booked", today: true },
            { key: "15", weekday: "Fri", day: 15, note: "2 booked" },
            { key: "16", weekday: "Sat", day: 16, note: "Clear" },
          ]}
        />
        <AvailabilityRangeRow day="Mon" ranges={ranges} onChange={setRanges} />
        <UpcomingSessionToast patient="Laura Conti · 34 F" detail="Online consultation · Video · APT-20481" startsIn="04:52" allergies={["Penicillin"]} />
      </Demo>
    </Section>
  );
}
