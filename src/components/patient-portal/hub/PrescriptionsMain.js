"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly } from "@/lib/appointments";
import { myPrescriptions } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import styles from "./hub.module.css";

const STATUS = { issued: "In your account", sent_to_pharmacy: "Sent to pharmacy", dispensed: "Dispensed", void: "Cancelled" };

/** Prescriptions (Patient p.20-21, p.26): active and past, with how to take each medicine and the PDF. */
export default function PrescriptionsMain() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("active");
  const [viewing, setViewing] = useState(null);
  useEffect(() => {
    myPrescriptions().then(setData).catch((e) => setError(e.message));
  }, []);
  const list = data?.[tab] ?? [];
  return (
    <div className={styles.page}>
      <PageHeader title="Prescriptions" description="Medicines your Clinicyza doctors prescribed, how to take them, and where they were sent." actions={<Button href="/patient/repeat-prescriptions" iconLeft="repeat">Request a repeat</Button>} />
      <FilterTabs value={tab} onChange={setTab} options={[{ value: "active", label: `Active${data ? ` ${data.active.length}` : ""}` }, { value: "past", label: `Past${data ? ` ${data.past.length}` : ""}` }]} />
      {error ? (
        <ErrorState title="Couldn't load prescriptions" description={error} />
      ) : !data ? (
        <SkeletonLines lines={5} />
      ) : !list.length ? (
        <EmptyState icon="pill" title={tab === "active" ? "No active prescriptions" : "No past prescriptions"} description="Prescriptions from your consultations appear here." />
      ) : (
        list.map((p) => (
          <section key={p.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <p className={styles.eyebrow}>
                  {p.number} · {dayOnly(p.sentAt)}
                </p>
                <h2 className={styles.cardTitle}>{p.medications.map((m) => m.name).join(" · ")}</h2>
                <p className={styles.muted}>Prescribed by {p.doctor}</p>
              </div>
              <span className={`${styles.chip} ${p.status === "void" ? styles.chipWarn : ""}`}>{STATUS[p.status]}</span>
            </div>
            <ul className={styles.list}>
              {p.medications.map((m) => (
                <li key={m.name} className={styles.row}>
                  <span className={styles.grow}>
                    <strong>{m.name}</strong>
                    <small>
                      {m.how}
                      {m.days ? ` · ${m.days} days (until ${dayOnly(m.endsAt)})` : ""}
                      {m.quantity ? ` · qty ${m.quantity}` : ""}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
            {p.instructions && <p className={styles.note}>{p.instructions}</p>}
            {p.voidReason && <p className={styles.note}>Cancelled: {p.voidReason}</p>}
            <div className={styles.actions}>
              {p.pharmacy && <span className={styles.muted}>Pharmacy: {p.pharmacy}</span>}
              <Button size="sm" variant="secondary" onClick={() => setViewing({ id: p.id, number: p.number, typeLabel: "Prescription", status: p.status === "void" ? "void" : "viewed", voidReason: p.voidReason })}>
                View PDF
              </Button>
            </div>
          </section>
        ))
      )}
      <PdfViewer role="patient" doc={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
