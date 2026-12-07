"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import Link from "next/link";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { STATUS_BADGE, dayOnly, euro, timeOnly } from "@/lib/appointments";
import { DOC_TYPES } from "@/lib/documents";
import { adminPatient, adminPatientReset, adminPatientStatus } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Tabs from "@/ui-components/navigation/Tabs";
import styles from "./ops.module.css";

/** Patient profile (Admin p.21, p.48): tabs + Message, Book for patient, Suspend, Reset password. */
export default function PatientProfileMain({ id }) {
  const { message } = App.useApp();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("overview");
  const [viewing, setViewing] = useState(null);
  const load = useCallback(() => adminPatient(id).then(setD).catch((e) => setError(e.message)), [id]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  if (error) return <ErrorState title="Couldn't open this patient" description={error} />;
  if (!d) return <SkeletonLines lines={8} />;
  const p = d.patient;
  const act = async (fn, ok) => {
    try {
      await fn();
      message.success(ok);
      load();
    } catch (e) {
      message.error(e.message);
    }
  };
  const tabs = [["overview", "Overview"], ["appointments", `Appointments ${d.appointments.length}`], ["records", "Medical records"], ["prescriptions", "Prescriptions"], ["documents", "Documents"], ["payments", "Payments"], ["chats", "Chats"], ["activity", "Activity log"]].map(([key, label]) => ({ key, label }));
  const docRow = (x) => (
    <li key={x.id}>
      <span>{DOC_TYPES[x.type]?.label} · {x.number} · {x.doctor}</span>
      <span>
        <small>{x.sentAt ? dayOnly(x.sentAt) : ""} · {x.status}</small>{" "}
        <Button size="xs" variant="ghost" onClick={() => setViewing({ id: x.id, number: x.number, typeLabel: DOC_TYPES[x.type]?.label, status: x.status === "void" ? "void" : "sent" })}>View</Button>
      </span>
    </li>
  );
  return (
    <div className={styles.stack}>
      <Link href="/admin/patients/all">← Patients</Link>
      <div className={styles.head}>
        <div>
          <h1>{p.name}</h1>
          <p className={styles.muted}>{[p.patientNumber, p.email, p.phone, p.country].filter(Boolean).join(" · ")}</p>
        </div>
        <div className={styles.actions}>
          <StatusBadge tone={p.status === "active" ? "success" : "danger"} icon={null}>{p.status === "active" ? "Active" : "Suspended"}</StatusBadge>
          <Button size="sm" variant="secondary" href={d.chats[0] ? `/admin/chat-monitor?c=${d.chats[0].id}` : "/admin/chat-monitor"}>Message</Button>
          <Button size="sm" variant="secondary" href={`/admin/appointments?create=1&patient=${encodeURIComponent(p.email)}`}>Book for patient</Button>
          <Button size="sm" variant="secondary" onClick={() => act(() => adminPatientReset(id), `Reset email sent to ${p.email}`)}>Reset password</Button>
          <Button size="sm" variant={p.status === "active" ? "destructive" : "secondary"} onClick={() => act(() => adminPatientStatus(id, p.status !== "active"), p.status === "active" ? "Patient suspended and signed out" : "Patient reactivated")}>{p.status === "active" ? "Suspend" : "Reactivate"}</Button>
        </div>
      </div>
      <Tabs items={tabs} value={tab} onChange={setTab} ariaLabel="Patient" />
      <section className={styles.card}>
        {tab === "overview" && (
          <dl className={styles.facts}>
            <div><dt>Date of birth</dt><dd>{p.dateOfBirth ? dayOnly(p.dateOfBirth, "UTC") : "—"}</dd></div>
            <div><dt>Gender</dt><dd>{p.gender ?? "—"}</dd></div>
            <div><dt>Joined</dt><dd>{dayOnly(p.joined)}</dd></div>
            <div><dt>Last sign-in</dt><dd>{p.lastLogin ? `${dayOnly(p.lastLogin)} ${timeOnly(p.lastLogin)}` : "—"}</dd></div>
            <div><dt>Allergies</dt><dd>{p.allergies.join(", ") || "None recorded"}</dd></div>
            <div><dt>Medications</dt><dd>{p.medications.join(", ") || "None recorded"}</dd></div>
            <div><dt>Email</dt><dd>{p.emailInvalid ? "Marked invalid (bounced)" : "Deliverable"}</dd></div>
          </dl>
        )}
        {tab === "appointments" && <ul className={styles.list}>{d.appointments.map((a) => <li key={a.id}><Link href={`/admin/appointments?open=${a.id}`}>{a.number} · {a.service.name} with {a.doctor?.name}</Link><span><small>{dayOnly(a.startsAt)} {timeOnly(a.startsAt)}</small> <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">{STATUS_BADGE[a.status]?.label}</StatusBadge></span></li>)}{!d.appointments.length && <p className={styles.muted}>No appointments.</p>}</ul>}
        {tab === "records" && <ul className={styles.list}>{d.records.map((r) => <li key={r.id}><span>{r.title}</span><small>{r.type.replace("_", " ")} · {dayOnly(r.date)}</small></li>)}{!d.records.length && <p className={styles.muted}>No records.</p>}</ul>}
        {tab === "prescriptions" && <ul className={styles.list}>{d.prescriptions.map(docRow)}{!d.prescriptions.length && <p className={styles.muted}>No prescriptions.</p>}</ul>}
        {tab === "documents" && <ul className={styles.list}>{d.documents.map(docRow)}{!d.documents.length && <p className={styles.muted}>No documents.</p>}</ul>}
        {tab === "payments" && <ul className={styles.list}>{d.payments.map((x) => <li key={x.id}><Link href={`/admin/payments?open=${x.id}`}>{x.number}</Link><small>{euro(x.amount)} · {x.status.replace("_", " ")} · {dayOnly(x.createdAt)}</small></li>)}{!d.payments.length && <p className={styles.muted}>No payments.</p>}</ul>}
        {tab === "chats" && <ul className={styles.list}>{d.chats.map((c) => <li key={c.id}><Link href={`/admin/chat-monitor?c=${c.id}`}>With {c.doctor}</Link><small>{c.flagged ? "Flagged · " : ""}{c.locked ? "Locked · " : ""}{dayOnly(c.lastMessageAt)}</small></li>)}{!d.chats.length && <p className={styles.muted}>No conversations.</p>}</ul>}
        {tab === "activity" && <ol className={styles.timeline}>{d.activity.map((a) => <li key={a.id}>{a.text}{a.ref ? ` · ${a.ref}` : ""}<small>{new Date(a.at).toLocaleString("en-GB")} · {a.by}</small></li>)}</ol>}
      </section>
      <PdfViewer role="admin" doc={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
