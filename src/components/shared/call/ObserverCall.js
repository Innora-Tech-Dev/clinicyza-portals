"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCall, leaveCall, observe } from "@/services/video";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import CallChat from "./CallChat";
import CallControls from "./CallControls";
import CallStage from "./CallStage";
import CallTopBar from "./CallTopBar";
import { Message, PreviewNotice } from "./PatientCall";
import { clock, useEngine, useNow, usePoll } from "./useEngine";
import styles from "./call.module.css";

/**
 * Admin "Join as observer" (Admin p.12, p.16): camera and mic stay off; participants see a "Clinicyza
 * observer" chip. Admins can post in the chat as the Clinicyza Care Team.
 */
export default function ObserverCall({ id }) {
  const router = useRouter();
  const now = useNow(1000);
  const [call, setCall] = useState(null);
  const [error, setError] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [chat, setChat] = useState(false);
  const { state } = useEngine(credentials, { observer: true });

  useEffect(() => {
    let cancelled = false;
    observe(id)
      .then((c) => {
        if (cancelled) return;
        setCall(c);
        if (c.join) setCredentials(c.join);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [id]);
  usePoll(useCallback(() => getCall("admin", id).then(setCall).catch(() => {}), [id]), 5000, Boolean(call));

  const leave = async () => {
    await leaveCall("admin", id).catch(() => null);
    setCredentials(null);
    router.push("/admin/appointments");
  };

  if (error) return <Message icon="alert" title="Couldn't observe this call" text={error} action={<Button href="/admin/appointments">Appointments</Button>} />;
  if (!call) return <p className={styles.loading}>Joining as observer…</p>;
  if (!call.join && call.state !== "open") return <Message icon="clock" title="This call isn't open" text={call.state === "too_early" ? "Observers can join from 10 minutes before the start." : "The call has ended or was cancelled."} action={<Button href="/admin/appointments">Appointments</Button>} />;

  const started = call.admittedAt ? new Date(call.admittedAt).getTime() : null;
  return (
    <div className={`${styles.callFrame} ${styles.doctorFrame} ${chat ? styles.withPanel : ""}`}>
      <div className={styles.callMain}>
        <CallTopBar title={`${call.appointment.number} · ${call.appointment.service}`} subtitle={`${call.patient.name} with ${call.doctor.name}`} elapsed={started ? clock(now - started) : null} quality={state.quality} />
        {call.provider === "preview" && <PreviewNotice who="the participants" compact />}
        <p className={styles.banner} role="note">
          <Icon name="eye" size={16} /> You&apos;re observing as Clinicyza observer. Your camera and microphone are off, and participants can see you&apos;re here.
        </p>
        <p className={styles.presenceLine}>
          Patient: {call.patient.online ? (call.admittedAt ? "in the call" : "in the waiting room") : "not on the call"} · Doctor: {call.doctor.online ? "in the call" : "not on the call"}
        </p>
        <CallStage state={state} me={{ name: "Observer" }} other={{ name: call.doctor.name, statusLine: call.provider === "preview" ? "Preview mode — participants' video appears here once the video service is connected." : "Connecting…" }} observing />
        <CallControls
          items={[
            { key: "chat", icon: "message", label: "Chat", active: chat, onClick: () => setChat((c) => !c) },
            { key: "leave", icon: "phoneOff", label: "Stop observing", danger: true, onClick: leave },
          ]}
        />
      </div>
      {chat && (
        <aside className={`${styles.panel} ${styles.panelDark}`} aria-label="Chat">
          <header className={styles.panelHead}>
            <strong>Chat</strong>
            <button type="button" className={styles.iconBtnDark} onClick={() => setChat(false)} aria-label="Close chat">
              <Icon name="x" size={18} />
            </button>
          </header>
          <CallChat role="admin" appointmentId={id} otherName="the doctor and patient" dark />
        </aside>
      )}
    </div>
  );
}
