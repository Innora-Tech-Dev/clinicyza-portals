"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly, euro } from "@/lib/appointments";
import { myProfile, myQuickRequests, quickCatalogue } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import styles from "../hub/hub.module.css";

const FLOW = [["submitted", "Submitted"], ["in_review", "Doctor reviewing"], ["approved", "Prescription issued"]];

/** Quick services (Patient p.23, p.30): catalogue + my quick bookings with a status tracker. */
export default function QuickMain() {
  const [country, setCountry] = useState(null);
  const [items, setItems] = useState(null);
  const [mine, setMine] = useState(null);
  useEffect(() => {
    myProfile().then((p) => setCountry(p.country || "IT")).catch(() => setCountry("IT"));
    myQuickRequests().then(setMine).catch(() => setMine([]));
  }, []);
  useEffect(() => {
    if (country) quickCatalogue(country).then(setItems).catch(() => setItems([]));
  }, [country]);
  return (
    <div className={styles.page}>
      <PageHeader title="Quick services" description="Answer a few questions and a doctor reviews them — no video call needed. Usually within a day." />
      {mine?.length > 0 && (
        <section className={styles.card} aria-labelledby="my-quick">
          <h2 id="my-quick" className={styles.cardTitle}>My quick bookings</h2>
          <ul className={styles.list} style={{ marginTop: 12 }}>
            {mine.map((r) => {
              const idx = FLOW.findIndex(([k]) => k === r.status);
              return (
                <li key={r.id} className={styles.row}>
                  <span className={styles.grow}>
                    <strong>{r.service}</strong>
                    <small>{r.number} · {dayOnly(r.createdAt)}{r.doctor ? ` · ${r.doctor}` : ""}</small>
                    <span className={styles.tracker}>
                      {r.status === "declined" ? <span className={`${styles.trackStep} ${styles.trackBad}`}>Declined · refunded</span> : r.status === "consultation" ? <span className={`${styles.trackStep} ${styles.trackOn}`}>Video consultation needed</span> : FLOW.map(([k, l], i) => <span key={k} className={`${styles.trackStep} ${i <= idx ? styles.trackOn : ""}`}>{l}</span>)}
                    </span>
                    {r.decisionNote && <small>Doctor: {r.decisionNote}</small>}
                    {r.creditCode && <small>Use code <strong>{r.creditCode}</strong> when you book — your fee is credited.</small>}
                  </span>
                  {r.status === "approved" && <Button size="sm" variant="secondary" href="/patient/prescriptions">Prescription</Button>}
                  {r.status === "consultation" && <Button size="sm" href="/patient/book">Book video consultation</Button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!items ? (
        <SkeletonLines lines={5} />
      ) : !items.length ? (
        <p className={styles.muted}>No quick services are available in your country yet.</p>
      ) : (
        <div className={styles.grid2}>
          {items.map((s) => (
            <section key={s.id} className={styles.card}>
              <p className={styles.eyebrow}>{s.category}</p>
              <h2 className={styles.cardTitle}>{s.name}</h2>
              <p className={styles.muted} style={{ margin: "8px 0" }}>{s.summary}</p>
              <div className={styles.actions} style={{ justifyContent: "space-between", alignItems: "center" }}>
                <strong>{euro(s.price)} · reply within {s.slaHours} h</strong>
                <Link href={`/patient/quick-services/${s.slug}`}><Button size="sm">Start</Button></Link>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
