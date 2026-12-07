"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import StatusActions from "@/components/shared/appointments/StatusActions";
import { doctorQueue } from "@/services/appointments";
import { OUTCOME_LABEL, timeOnly, viewerZone } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import DoctorAppointmentDrawer from "./DoctorAppointmentDrawer";
import styles from "./appointments.module.css";

const REFRESH_MS = 15_000;

/**
 * Consultation queue (Doctor p.18): today's patients by stage, refreshed every 15 s.
 * The video waiting room arrives with video consultations (M7); until then "Ready" = starting within the hour.
 */
export default function QueueMain() {
  const tz = viewerZone();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(() => doctorQueue().then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const columns = data && [
    { key: "ready", title: "Ready", tone: "info", items: data.ready, empty: "Nobody due in the next hour." },
    { key: "inSession", title: "In session", tone: "violet", items: data.inSession, empty: "Start a consultation from Ready." },
    { key: "done", title: "Done today", tone: "success", items: data.done, empty: "Completed consultations appear here." },
  ];

  return (
    <>
      <PageHeader title="Consultation queue" description="Today's consultations by stage." />
      {error ? (
        <ErrorState title="Couldn't load the queue" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <>
          <p className={styles.liveBar} role="status">
            <i className={styles.liveDot} aria-hidden="true" />
            <strong>Live queue · refreshes every 15 s</strong>
            <span>
              {data.ready.length} ready · {data.inSession.length} in session · {data.done.length} done · {data.later.length} later today
            </span>
          </p>
          <div className={styles.board}>
            {columns.map((c) => (
              <section key={c.key} className={styles.column} aria-labelledby={`q-${c.key}`}>
                <h2 id={`q-${c.key}`} className={styles.columnHead}>
                  <i className={`${styles.columnDot} ${styles[`dot_${c.tone}`]}`} aria-hidden="true" />
                  {c.title}
                  <span className={`${styles.columnCount} tabular`}>{c.items.length}</span>
                </h2>
                {c.items.length ? (
                  c.items.map((a) => (
                    <article key={a.id} className={styles.ticket}>
                      <div className={styles.ticketHead}>
                        <Avatar name={a.patient?.name ?? "?"} size="sm" />
                        <span>
                          <strong>{a.patient?.name}</strong>
                          <small>{[a.patient?.age != null && `${a.patient.age}`, a.patient?.gender?.[0]?.toUpperCase(), "Video"].filter(Boolean).join(" · ")}</small>
                        </span>
                        <strong className="tabular">{timeOnly(a.startsAt, tz)}</strong>
                      </div>
                      {a.call?.waiting && (
                        <StatusBadge tone="warning" size="sm" icon="clock">
                          In the waiting room
                        </StatusBadge>
                      )}
                      {a.intake?.reason && <p>{a.intake.reason.length > 90 ? `${a.intake.reason.slice(0, 90)}…` : a.intake.reason}</p>}
                      <div className={styles.ticketActions}>
                        {a.allergies?.map((x) => (
                          <StatusBadge key={x} tone="warning" size="sm" icon="alert">{x}</StatusBadge>
                        ))}
                        {a.outcome && <StatusBadge tone="success" size="sm" icon="check">{OUTCOME_LABEL[a.outcome]}</StatusBadge>}
                        {a.status === "NO_SHOW_PATIENT" && <StatusBadge status="no_show" size="sm">Patient didn&apos;t join</StatusBadge>}
                      </div>
                      <div className={styles.ticketActions}>
                        {["ready", "inSession"].includes(c.key) && (
                          <Button size="sm" iconLeft="video" href={`/doctor/call/${a.id}`}>
                            {a.call?.waiting ? "Admit & open" : c.key === "inSession" ? "Return to call" : "Join call"}
                          </Button>
                        )}
                        <Button size="sm" variant="soft" href={`/doctor/consultations/${a.id}`}>
                          Workspace
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setOpenId(a.id)}>
                          Details
                        </Button>
                        <StatusActions role="doctor" appt={a} onChanged={load} label="Status" />
                      </div>
                    </article>
                  ))
                ) : (
                  <p className={styles.empty}>{c.empty}</p>
                )}
              </section>
            ))}
          </div>
          <div className={styles.later}>
            <strong>Later today</strong>
            {data.later.length ? (
              data.later.map((a) => (
                <button key={a.id} type="button" onClick={() => setOpenId(a.id)} style={{ border: 0, background: "none", padding: 0, cursor: "pointer" }}>
                  <StatusBadge tone="lavender" size="sm" icon={null}>{timeOnly(a.startsAt, tz)} {a.patient?.name} · {a.service.name}</StatusBadge>
                </button>
              ))
            ) : (
              <span className={styles.free}>Nothing else booked today.</span>
            )}
            <Button size="sm" variant="ghost" href="/doctor/appointments" icon="arrow">
              All appointments
            </Button>
          </div>
        </>
      )}
      <DoctorAppointmentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </>
  );
}
