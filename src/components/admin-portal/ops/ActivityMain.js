"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { adminDoctorActivity, adminPatientActivity } from "@/services/clinical";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import styles from "./ops.module.css";

/** Activity timeline across patients (Admin p.48) or doctor activity logs (Admin p.51). */
export default function ActivityMain({ who = "patients" }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    (who === "patients" ? adminPatientActivity() : adminDoctorActivity({ limit: 200 })).then(setItems).catch(() => setItems([]));
  }, [who]);
  return (
    <>
      <PageHeader title={who === "patients" ? "Patient activity" : "Doctor activity logs"} description={who === "patients" ? "Bookings, calls, documents and account changes across all patients, newest first." : "What doctors did in the platform — sign-ins, notes, documents, status changes."} />
      <section className={styles.card}>
        {!items ? (
          <SkeletonLines lines={8} />
        ) : !items.length ? (
          <p className={styles.muted}>No activity yet.</p>
        ) : (
          <ol className={styles.timeline}>
            {items.map((a) => (
              <li key={a.id}>
                {who === "patients" ? (
                  <>
                    <strong>{a.patient}</strong> · {a.href ? <Link href={a.href}>{a.text}</Link> : a.text} {a.ref && `· ${a.ref}`}
                    <small>{new Date(a.at).toLocaleString("en-GB")}{a.by ? ` · by ${a.by}` : ""}</small>
                  </>
                ) : (
                  <>
                    <strong>{a.doctor}</strong> · {a.action.replace(/[._]/g, " ")} {a.target && `· ${a.target}`}
                    <small>{new Date(a.at).toLocaleString("en-GB")}{a.ip ? ` · ${a.ip}` : ""}</small>
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
