"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import DocStatusBadge from "@/components/shared/documents/DocStatusBadge";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { OUTCOME_LABEL, STATUS_BADGE, dayOnly, timeOnly } from "@/lib/appointments";
import { BUILDER_ORDER, DOC_TYPES, diagnosisLabel } from "@/lib/documents";
import { patientProfile } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import Tabs from "@/ui-components/navigation/Tabs";
import PatientCare from "../care/PatientCare";
import NewDocumentModal from "../documents/NewDocumentModal";
import styles from "./patients.module.css";

/** Patient profile (spec M7): Summary, Appointments, Notes, Prescriptions, Documents, Lab & imaging, Care programmes, Chat. */
export default function PatientProfileMain({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("summary");
  const [viewing, setViewing] = useState(null);
  const [creating, setCreating] = useState(null);

  const load = useCallback(() => patientProfile(id).then((d) => (setData(d), setError(null))).catch((e) => setError(e)), [id]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (error) return <ErrorState title={error.status === 403 ? "Not one of your patients" : "Couldn't open this patient"} description={error.message} />;
  if (!data) return <SkeletonLines lines={10} />;
  const p = data.patient;
  const s = data.stats;
  const open = (d) => setViewing({ ...d, patient: { name: p.name } });

  const tabs = [
    { key: "summary", label: "Summary" },
    { key: "appointments", label: "Appointments", count: data.appointments.length },
    { key: "notes", label: "Notes", count: data.notes.length },
    { key: "prescriptions", label: "Prescriptions", count: data.prescriptions.length },
    { key: "documents", label: "Documents", count: data.documents.length },
    { key: "lab", label: "Lab & imaging", count: data.labImaging.length },
    { key: "care", label: "Care programmes" },
    { key: "chat", label: "Chat" },
  ];
  const upcoming = data.appointments.find((a) => a.upcoming);

  return (
    <div className={styles.page}>
      <Link href="/doctor/patients" className={styles.back}>
        <Icon name="back" size={16} /> My patients
      </Link>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Avatar name={p.name} size="lg" />
          <div>
            <h1 className={styles.name}>{p.name}</h1>
            <p className={styles.muted}>{[p.age != null && `${p.age} ${p.sex}`.trim(), p.dob && `DOB ${dayOnly(p.dob, "UTC")}`, p.country, p.patientNumber].filter(Boolean).join(" · ")}</p>
          </div>
          {p.allergies.length ? (
            <StatusBadge tone="warning" icon="alert">
              Allergies: {p.allergies.join(", ")}
            </StatusBadge>
          ) : (
            <StatusBadge tone="success" icon="check">
              No known allergies
            </StatusBadge>
          )}
          {s.followUp && <StatusBadge tone="violet" icon="calClock">Follow-up due</StatusBadge>}
        </div>
        <div className={styles.headActions}>
          {upcoming && (
            <Button variant="soft" href={`/doctor/consultations/${upcoming.id}`}>
              Open next consultation
            </Button>
          )}
          <Button variant="secondary" href={`/doctor/medical-records?patient=${p.id}`}>
            Records
          </Button>
        </div>
      </header>
      <Tabs items={tabs} value={tab} onChange={setTab} ariaLabel="Patient" />

      {tab === "summary" && (
        <div className={styles.grid2}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>At a glance</h2>
            <dl className={styles.facts}>
              <Fact label="Visits" value={`${s.visits} · ${s.completed} completed`} />
              <Fact label="Last visit" value={s.lastVisit ? dayOnly(s.lastVisit) : "—"} />
              <Fact label="Next appointment" value={s.nextVisit ? `${dayOnly(s.nextVisit)} ${timeOnly(s.nextVisit)}` : "No booking"} />
              <Fact label="Current medications" value={p.medications.length ? p.medications.join(", ") : "None recorded"} />
              <Fact label="Preferred pharmacy" value={p.pharmacy?.name ?? "—"} />
            </dl>
          </section>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Latest note</h2>
            {data.notes[0] ? <NoteCard note={data.notes[0]} /> : <p className={styles.muted}>No consultation notes yet.</p>}
          </section>
          <section className={`${styles.card} ${styles.span2}`}>
            <h2 className={styles.cardTitle}>New document</h2>
            <div className={styles.newDocs}>
              {BUILDER_ORDER.map((t) => (
                <Button key={t} size="sm" variant="secondary" iconLeft={DOC_TYPES[t].icon} onClick={() => setCreating(t)}>
                  {DOC_TYPES[t].label}
                </Button>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "appointments" && (
        <List empty="No appointments with you yet." items={data.appointments}>
          {(a) => (
            <li key={a.id} className={styles.row}>
              <span>
                <strong>
                  {dayOnly(a.startsAt)} {timeOnly(a.startsAt)}
                </strong>{" "}
                · {a.service} · {a.number}
                {a.reason && <small className={styles.block}>{a.reason}</small>}
              </span>
              <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">
                {a.outcome ? OUTCOME_LABEL[a.outcome] : STATUS_BADGE[a.status]?.label}
              </StatusBadge>
              <Button size="xs" variant="secondary" href={`/doctor/consultations/${a.id}`}>
                Workspace
              </Button>
            </li>
          )}
        </List>
      )}

      {tab === "notes" && (
        <List empty="No consultation notes yet." items={data.notes}>
          {(n) => (
            <li key={n.id} className={styles.card}>
              <NoteCard note={n} />
            </li>
          )}
        </List>
      )}

      {(tab === "prescriptions" || tab === "documents") && (
        <List empty={tab === "prescriptions" ? "No prescriptions yet." : "No documents yet."} items={tab === "prescriptions" ? data.prescriptions : data.documents}>
          {(d) => (
            <li key={d.id} className={styles.row}>
              <span>
                <strong>{d.typeLabel}</strong> · {d.number} · {dayOnly(d.date)}
                <small className={styles.block}>
                  {d.summary || ""} {d.mine ? "" : `· ${d.doctor}`}
                </small>
              </span>
              <DocStatusBadge status={d.status} />
              {d.status === "draft" ? (
                <Button size="xs" variant="secondary" href={`/doctor/documents/${d.id}`}>
                  Edit
                </Button>
              ) : (
                <Button size="xs" variant="secondary" disabled={!d.mine} title={d.mine ? undefined : "Issued by another doctor"} onClick={() => open(d)}>
                  View
                </Button>
              )}
            </li>
          )}
        </List>
      )}

      {tab === "lab" && (
        <List empty="No lab or imaging orders or results yet." items={data.labImaging}>
          {(x) => (
            <li key={x.id} className={styles.row}>
              <span>
                <strong>{x.kind === "order" ? x.typeLabel : x.typeLabel}</strong> · {x.kind === "order" ? x.number : x.title} · {dayOnly(x.date)}
                {x.source && <small className={styles.block}>{x.source}</small>}
              </span>
              {x.kind === "order" ? <DocStatusBadge status={x.status} /> : <StatusBadge tone="info" icon="folder" size="sm">Result</StatusBadge>}
              {x.kind === "order" ? (
                x.status === "draft" ? (
                  <Button size="xs" variant="secondary" href={`/doctor/documents/${x.id}`}>
                    Edit
                  </Button>
                ) : (
                  <Button size="xs" variant="secondary" disabled={!x.mine} onClick={() => open(x)}>
                    View
                  </Button>
                )
              ) : (
                <Button size="xs" variant="secondary" href={`/doctor/medical-records?patient=${p.id}&open=${x.id}`}>
                  Open
                </Button>
              )}
            </li>
          )}
        </List>
      )}

      {tab === "care" && <PatientCare patientId={id} />}
      {tab === "chat" && <EmptyState icon="message" title="Patient chat arrives in milestone 10" description="Your conversation with this patient will appear here." />}

      <PdfViewer role="doctor" doc={viewing} onClose={() => setViewing(null)} />
      <NewDocumentModal key={creating ?? "none"} type={creating ?? "prescription"} open={Boolean(creating)} patientId={p.id} onClose={() => setCreating(null)} />
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function NoteCard({ note }) {
  return (
    <div className={styles.note}>
      <p className={styles.muted}>
        {dayOnly(note.date)} · {note.appointment} · {note.mine ? "You" : note.doctor}
      </p>
      {note.diagnoses.length > 0 && <p>
          <strong>Diagnosis:</strong> {note.diagnoses.map(diagnosisLabel).join("; ")}
        </p>}
      {note.subjective && <p className={styles.clamp}>
          <strong>S:</strong> {note.subjective}
        </p>}
      {note.plan && <p className={styles.clamp}>
          <strong>P:</strong> {note.plan}
        </p>}
      {note.mine && (
        <Link href={`/doctor/consultations/${note.appointmentId}?tab=notes`} className={styles.link}>
          Open consultation
        </Link>
      )}
    </div>
  );
}

function List({ items, empty, children }) {
  if (!items.length) return <p className={styles.muted}>{empty}</p>;
  return <ul className={styles.list}>{items.map(children)}</ul>;
}
