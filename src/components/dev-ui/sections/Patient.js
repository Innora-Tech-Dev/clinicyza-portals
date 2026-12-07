"use client";

import { useState } from "react";
import AppointmentCard from "@/ui-components/care/AppointmentCard";
import { EmergencyBanner, JoinNowBar, MaintenanceBanner, SessionExpired } from "@/ui-components/care/Banners";
import BottomSheet from "@/ui-components/care/BottomSheet";
import DocumentCard from "@/ui-components/care/DocumentCard";
import DoctorMiniCard from "@/ui-components/care/DoctorMiniCard";
import JoinLiveCard from "@/ui-components/care/JoinLiveCard";
import MedicationCard from "@/ui-components/care/MedicationCard";
import StepProgress from "@/ui-components/care/StepProgress";
import TimeSlotPicker from "@/ui-components/care/TimeSlotPicker";
import Button from "@/ui-components/buttons/Button";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

const inMinutes = (m) => new Date(Date.now() + m * 60_000).toISOString();

export default function Patient({ now }) {
  const [doctor, setDoctor] = useState("bellini");
  const [day, setDay] = useState("11");
  const [slot, setSlot] = useState("10:30");
  // Fixed offsets from page load so countdowns tick realistically
  const startsAt = now ? inMinutes(18 * 60 + 42) : null;

  return (
    <Section id="patient" title="Patient-specific components" refs="Patient p.2, p.9 · no family, packages or “Booked for” (spec §0)">
      <Demo label="Appointment card · upcoming / past / cancelled">
        <AppointmentCard appt={{ doctor: "Dr. Marco Bellini", specialty: "General practice", mode: "Video", when: "Wed 11 Nov · 10:30 CET", startsAt, joinOpensAt: startsAt && new Date(new Date(startsAt).getTime() - 10 * 60_000).toISOString(), joinOpensLabel: "10:20", status: "upcoming" }} />
        <AppointmentCard appt={{ doctor: "Dr. Claire Dubois", specialty: "Women's health", when: "14 Oct, 16:00", status: "completed" }} />
        <AppointmentCard appt={{ doctor: "Dr. Marco Bellini", specialty: "GP", when: "2 Sep, 09:00", status: "cancelled", refunded: "€35" }} />
      </Demo>
      <Demo label="“Join call” live card · doctor mini-cards">
        <JoinLiveCard doctor="Dr. Marco Bellini" detail="General practice · video consultation" startedAgo="2 min ago" />
        <div className={styles.grid2}>
          <DoctorMiniCard doctor={{ name: "Dr. Marco Bellini", specialty: "GP", languages: ["IT", "EN"], rating: 4.9, reviews: 312, seenBefore: true }} selected={doctor === "bellini"} onSelect={() => setDoctor("bellini")} />
          <DoctorMiniCard doctor={{ name: "Dr. Claire Dubois", specialty: "Women's health", languages: ["FR", "EN", "IT"], rating: 4.8, reviews: 198 }} selected={doctor === "dubois"} onSelect={() => setDoctor("dubois")} />
        </div>
      </Demo>
      <Demo label="Document card · 5 types">
        <DocumentCard doc={{ type: "prescription", meta: "Dr. Bellini · 30 Oct" }} />
        <DocumentCard doc={{ type: "certificate", meta: "Dr. Bellini · 30 Oct" }} />
        <DocumentCard doc={{ type: "sick_note", meta: "3 days · 30 Oct" }} />
        <DocumentCard doc={{ type: "referral", meta: "Dermatology · 14 Oct" }} />
        <DocumentCard doc={{ type: "lab", meta: "Blood panel · 2 Oct" }} />
      </Demo>
      <Demo label="Medication card · refill status">
        <MedicationCard med={{ name: "Levothyroxine 50 mcg", instructions: "1 tablet each morning, before food", refill: "due", refillLabel: "Refill due in 5 days" }} onRequestRepeat={() => {}} />
        <MedicationCard med={{ name: "Cetirizine 10 mg", instructions: "1 tablet daily, as needed", refill: "approved" }} />
        <MedicationCard med={{ name: "Ramipril 5 mg", instructions: "1 tablet daily", refill: "reviewing" }} />
        <MedicationCard med={{ name: "Tramadol 50 mg", instructions: "Up to 4× daily", refill: "needs_consult" }} />
      </Demo>
      <Demo label="Step indicator (5 steps) · time-slot picker">
        <StepProgress steps={["Need", "Doctor & time", "Details", "Payment", "Done"]} current={1} caption="Choose doctor & time" />
        <TimeSlotPicker
          days={[
            { key: "10", weekday: "Tue", day: 10 },
            { key: "11", weekday: "Wed", day: 11 },
            { key: "12", weekday: "Thu", day: 12 },
            { key: "13", weekday: "Fri", day: 13 },
            { key: "14", weekday: "Sat", day: 14, disabled: true },
          ]}
          day={day}
          onDay={setDay}
          slots={[{ time: "09:00" }, { time: "09:30" }, { time: "10:30" }, { time: "11:00" }, { time: "11:30", taken: true }, { time: "14:00" }]}
          value={slot}
          onChange={setSlot}
          timezoneLabel="Milan (CET)"
        />
      </Demo>
      <Demo label="Bottom sheet · emergency banner">
        <div className={styles.phoneFrame}>
          <BottomSheet title="Your booking" meta="Step 2 of 5" summary="GP consultation · Dr. Bellini · Wed 11 Nov, 10:30" price="€35" action={<Button>Continue</Button>}>
            Coupon and price breakdown appear here.
          </BottomSheet>
        </div>
        <EmergencyBanner onBookUrgent={() => {}} />
      </Demo>
      <Demo label="“Join now” bar · maintenance banner · session expired" wide>
        <JoinNowBar doctor="Dr. Marco Bellini" detail="GP video" startsAt={now ? inMinutes(8.25) : null} />
        <MaintenanceBanner message="Sun 15 Nov, 02:00–03:00 CET. Video calls won't be affected." />
        <SessionExpired onLogin={() => {}} />
      </Demo>
    </Section>
  );
}
