"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, Rate } from "antd";
import AppointmentDetail from "@/components/shared/appointments/AppointmentDetail";
import CancelModal from "@/components/shared/appointments/CancelModal";
import RescheduleModal from "@/components/shared/appointments/RescheduleModal";
import { useNow } from "@/components/shared/call/useEngine";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { ROUTES } from "@/constants/constants";
import { getAppointment, listAppointments, reviewAppointment } from "@/services/appointments";
import { paymentLabel, STATUS_BADGE, when } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Tooltip from "@/ui-components/feedback/Tooltip";
import Tabs from "@/ui-components/navigation/Tabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./appointments.module.css";

const TABS = ["upcoming", "past", "cancelled"];
const EMPTY = {
  upcoming: { title: "No upcoming consultations", description: "Feeling unwell? See a licensed doctor in minutes." },
  past: { title: "No past consultations yet", description: "Completed consultations and their documents appear here." },
  cancelled: { title: "Nothing cancelled", description: "Cancelled consultations and their refunds appear here." },
};

/** Patient › Appointments (Patient p.16-17): Upcoming / Past / Cancelled, detail drawer, reschedule, cancel, review. */
export default function AppointmentsMain() {
  const [tab, setTab] = useState("upcoming");
  const [data, setData] = useState({ tab: null, value: null, error: null });
  const [openId, setOpenId] = useState(null);

  const load = useCallback(
    (t) =>
      listAppointments("patient", { tab: t })
        .then((value) => setData({ tab: t, value, error: null }))
        .catch((e) => setData({ tab: t, value: null, error: e.message })),
    [],
  );
  useEffect(() => {
    load(tab);
  }, [tab, load]);

  // Deep link from emails / the dashboard: /patient/appointments?open=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("open");
    if (id) setTimeout(() => setOpenId(id), 0);
  }, []);

  const current = data.tab === tab ? data : { value: null, error: null };
  const items = current.value?.items ?? [];
  const counts = current.value?.counts ?? data.value?.counts;

  const columns = [
    {
      title: "Date & time",
      key: "when",
      render: (_, a) => (
        <span className={styles.whenCell}>
          <strong>{when(a.startsAt, a.timezone).split(" · ")[0]}</strong>
          <small className="tabular">{when(a.startsAt, a.timezone).split(" · ")[1]}</small>
        </span>
      ),
    },
    { title: "Doctor", key: "doctor", render: (_, a) => <span className={styles.who}><Avatar name={a.doctor?.name ?? "?"} size="sm" /><span><strong>{a.doctor?.name}</strong><small>{a.doctor?.title}</small></span></span> },
    { title: "Service", key: "service", render: (_, a) => a.service.name },
    { title: "Status", key: "status", render: (_, a) => <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">{STATUS_BADGE[a.status]?.label}</StatusBadge> },
    { title: "Payment", key: "payment", render: (_, a) => <span className={styles.muted}>{paymentLabel(a)}</span> },
    { title: <span className="sr-only">Open</span>, key: "open", hideable: false, width: 110, render: (_, a) => <Button size="sm" variant="soft" onClick={() => setOpenId(a.id)}>Details</Button> },
  ];

  return (
    <>
      <PageHeader title="Appointments" description="View, manage and book your consultations." actions={<Button size="sm" iconLeft="plus" href={ROUTES.bookConsultation}>Book</Button>} />

      <div className={styles.stats}>
        {[["Total", counts?.total], ["Upcoming", counts?.upcoming], ["Completed", counts?.completed], ["Cancelled", counts?.cancelled]].map(([label, n]) => (
          <div key={label} className={styles.stat}>
            <strong className="tabular">{n ?? "–"}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <Tabs value={tab} onChange={setTab} ariaLabel="Appointments" items={TABS.map((t) => ({ key: t, label: t[0].toUpperCase() + t.slice(1), count: counts?.[t] }))} />

      <div className={styles.list}>
        {current.error ? (
          <ErrorState title="Couldn't load your appointments" description={current.error} onRetry={() => load(tab)} />
        ) : !current.value ? (
          <SkeletonLines lines={5} />
        ) : !items.length ? (
          <EmptyState icon="calendar" title={EMPTY[tab].title} description={EMPTY[tab].description} action={tab === "upcoming" ? <Button size="sm" href={ROUTES.bookConsultation} icon="arrow">Book consultation</Button> : null} />
        ) : (
          <>
            <div className={styles.desktop}>
              <DataTable columns={columns} data={items} pagination={false} onRow={(a) => ({ onClick: () => setOpenId(a.id), style: { cursor: "pointer" } })} />
            </div>
            <ul className={styles.cards}>
              {items.map((a) => (
                <li key={a.id}>
                  <button type="button" className={styles.card} onClick={() => setOpenId(a.id)}>
                    <span className={styles.who}>
                      <Avatar name={a.doctor?.name ?? "?"} size="md" />
                      <span>
                        <strong>{a.doctor?.name}</strong>
                        <small>{a.service.name} · {a.durationMinutes} min</small>
                      </span>
                    </span>
                    <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">{STATUS_BADGE[a.status]?.label}</StatusBadge>
                    <span className={styles.cardWhen}>{when(a.startsAt, a.timezone)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <AppointmentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={() => load(tab)} />
    </>
  );
}

/** Turns on `joinMinutesBefore` before the start (server-provided window). */
function JoinButton({ appt }) {
  const now = useNow(5000);
  const opens = new Date(appt.actions?.joinOpensAt ?? appt.startsAt).getTime();
  const open = now >= opens;
  return (
    <Button block variant={open ? "primary" : "secondary"} iconLeft="video" href={open ? `/patient/call/${appt.id}` : undefined} disabled={!open}>
      {open ? (appt.status === "IN_SESSION" ? "Rejoin the call" : "Join waiting room") : `Join call · opens ${new Date(opens).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: appt.timezone })}`}
    </Button>
  );
}

function AppointmentDrawer({ id, onClose, onChanged }) {
  const { message } = App.useApp();
  const [state, setState] = useState({ id: null, appt: null, error: null });
  const [modal, setModal] = useState(null); // cancel | reschedule
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    getAppointment("patient", id)
      .then((appt) => !cancelled && setState({ id, appt, error: null }))
      .catch((e) => !cancelled && setState({ id, appt: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const appt = state.id === id ? state.appt : null;
  const changed = (updated) => {
    setState({ id, appt: updated, error: null });
    setModal(null);
    onChanged();
  };
  const upcoming = appt?.status === "CONFIRMED";
  const live = upcoming || appt?.status === "IN_SESSION";
  const canReschedule = Boolean(appt?.actions?.canReschedule);

  const sendReview = async () => {
    setSending(true);
    try {
      changed(await reviewAppointment(appt.id, rating, comment.trim() || undefined));
      message.success("Thanks for your review");
    } catch (e) {
      message.error(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Drawer
        open={Boolean(id)}
        onClose={onClose}
        eyebrow="Consultation details"
        title={appt ? appt.service.name : "Loading…"}
        width={520}
        footer={
          appt && (
            <div className={styles.footer}>
              {upcoming && (
                <>
                  <Tooltip title={canReschedule ? null : appt.actions?.rescheduleProblem}>
                    <span>
                      <Button size="sm" variant="secondary" disabled={!canReschedule} onClick={() => setModal("reschedule")}>
                        Reschedule
                      </Button>
                    </span>
                  </Tooltip>
                  <Button size="sm" variant="secondary" disabled={!appt.actions?.canCancel} onClick={() => setModal("cancel")}>
                    Cancel
                  </Button>
                </>
              )}
              <Tooltip title="Messages with your doctor open in a coming update">
                <span>
                  <Button size="sm" variant="soft" iconLeft="message" disabled>
                    Message doctor
                  </Button>
                </span>
              </Tooltip>
              {!upcoming && (
                <Button size="sm" href={ROUTES.bookConsultation}>
                  {appt.status === "COMPLETED" ? "Book follow-up" : "Book again"}
                </Button>
              )}
            </div>
          )
        }
      >
        {state.id === id && state.error ? (
          <ErrorState title="Couldn't open this appointment" description={state.error} />
        ) : !appt ? (
          <SkeletonLines lines={8} />
        ) : (
          <AppointmentDetail role="patient" appt={appt}>
            {live && (
              <div className={styles.join}>
                <strong>Join link</strong>
                <p>The button turns on {appt.policy?.joinMinutesBefore ?? 10} minutes before your time. You can also join from the reminder email.</p>
                <JoinButton appt={appt} />
                {appt.calendar && (
                  <p className={styles.calendarLinks}>
                    Add to calendar:{" "}
                    <a href={appt.calendar.google} target="_blank" rel="noreferrer">Google</a> ·{" "}
                    <a href={`/api/v1/patient/appointments/${appt.id}/calendar`}>Apple / ICS</a> ·{" "}
                    <a href={appt.calendar.outlook} target="_blank" rel="noreferrer">Outlook</a>
                  </p>
                )}
              </div>
            )}
            {(appt.status === "COMPLETED" || appt.call?.endedAt) && !appt.review && (
              <div className={styles.review}>
                <strong>How was your visit with {appt.doctor?.name}?</strong>
                <Rate value={rating} onChange={setRating} aria-label="Rating" />
                <Input.TextArea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well? (optional)" aria-label="Review" />
                <Button size="sm" disabled={!rating} loading={sending} onClick={sendReview}>
                  Leave a review
                </Button>
              </div>
            )}
          </AppointmentDetail>
        )}
      </Drawer>
      <CancelModal role="patient" appointment={appt} open={modal === "cancel"} onClose={() => setModal(null)} onDone={changed} onReschedule={canReschedule ? () => setModal("reschedule") : null} />
      <RescheduleModal role="patient" appointment={appt} open={modal === "reschedule"} onClose={() => setModal(null)} onDone={changed} />
    </>
  );
}
