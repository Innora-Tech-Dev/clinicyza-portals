"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App, Modal } from "antd";
import { admit, getCall, leaveCall, runningLate } from "@/services/video";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Icon from "@/ui-components/icons/Icon";
import CallChat from "./CallChat";
import CallControls from "./CallControls";
import CallStage, { BigInitials } from "./CallStage";
import CallTopBar from "./CallTopBar";
import NotesPanel from "./NotesPanel";
import PreJoin from "./PreJoin";
import { Message, PreviewNotice } from "./PatientCall";
import { clock, useEngine, useNow, usePoll } from "./useEngine";
import styles from "./call.module.css";

/** Doctor call (Doctor p.17): pre-join → call (waiting for / admitting the patient) → call ended → complete. */
export default function DoctorCall({ id }) {
  const router = useRouter();
  const { message } = App.useApp();
  const now = useNow(1000);
  const [call, setCall] = useState(null);
  const [error, setError] = useState(null);
  const [phase, setPhase] = useState("prejoin"); // prejoin | incall | ended
  const [stream, setStream] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [panel, setPanel] = useState("chat"); // chat | notes | null
  const [busy, setBusy] = useState(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const { engine, state } = useEngine(credentials, { stream });

  const refresh = useCallback(async () => {
    try {
      const c = await getCall("doctor", id, { presence: phase === "incall" ? "in_call" : phase === "prejoin" ? "prejoin" : undefined });
      setCall(c);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [id, phase]);
  useEffect(() => {
    const t = setTimeout(refresh, 0);
    return () => clearTimeout(t);
  }, [refresh]);
  usePoll(refresh, phase === "ended" ? 30000 : 3000);

  const join = async (s) => {
    setBusy("join");
    try {
      const c = await getCall("doctor", id, { presence: "in_call", join: true });
      if (!c.join) throw new Error(c.state === "too_early" ? "The call opens 10 minutes before the start." : "This call can't be joined now.");
      setStream(s);
      setCall(c);
      setCredentials(c.join);
      setPhase("incall");
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const doAdmit = async () => {
    setBusy("admit");
    try {
      setCall(await admit(id));
      message.success("Patient admitted — consultation started");
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const late = async (minutes) => {
    try {
      setCall(await runningLate(id, minutes));
      message.success(`The patient sees you're running about ${minutes} min late`);
    } catch (e) {
      message.error(e.message);
    }
  };
  const end = async (forEveryone) => {
    setConfirmEnd(false);
    try {
      setCall(await leaveCall("doctor", id, forEveryone));
    } catch {
      /* the call screen still closes */
    }
    setCredentials(null);
    setPhase("ended");
  };
  if (error && !call) return <Message icon="alert" title="Couldn't open this consultation" text={error} action={<Button href="/doctor/appointments">Back to appointments</Button>} />;
  if (!call) return <p className={styles.loading}>Loading the consultation…</p>;
  const patient = call.patient;
  if (call.state === "cancelled") return <Message icon="calendar" title="This consultation isn't taking place" text="It was cancelled or marked as missed." action={<Button href="/doctor/appointments">Appointments</Button>} />;

  if (phase === "prejoin") {
    const opens = new Date(call.opensAt).getTime();
    return (
      <PreJoin
        name="You"
        title={`${call.appointment.service} · ${patient.name}`}
        actionLabel={`Join as ${call.doctor.name}`}
        disabledReason={call.state === "ended" ? "This call has ended" : call.state === "closed" ? "This call has closed" : now < opens ? `Opens in ${clock(opens - now)}` : null}
        busy={busy === "join"}
        ping={() => getCall("doctor", id)}
        onBack={() => router.push("/doctor/appointments")}
        onJoin={join}
      />
    );
  }

  if (phase === "ended") {
    const minutes = call.admittedAt && call.endedAt ? Math.max(1, Math.round((new Date(call.endedAt) - new Date(call.admittedAt)) / 60000)) : null;
    const done = call.appointment.status === "COMPLETED";
    return (
      <section className={styles.ended} aria-labelledby="dr-ended">
        <span className={styles.endedIcon}>
          <Icon name="check" size={40} />
        </span>
        <h1 id="dr-ended" className={styles.waitingTitle}>
          Call {call.endedAt ? "ended" : "left"}
        </h1>
        <p className={styles.muted}>
          {patient.name} · {call.appointment.service}
          {minutes ? ` · ${minutes} min` : ""}
        </p>
        {done ? (
          <p className={styles.muted}>This consultation is completed.</p>
        ) : call.admittedAt ? (
          <div className={styles.rateCard}>
            <strong>Finish in the consultation workspace</strong>
            <p className={styles.muted}>Write your notes, issue prescriptions and documents, then complete the consultation.</p>
            <Button block href={`/doctor/consultations/${id}?tab=notes`}>
              Open workspace
            </Button>
            <Button block variant="secondary" href={`/doctor/consultations/${id}?tab=notes&complete=1`}>
              Complete now
            </Button>
          </div>
        ) : null}
        <div className={styles.waitingActions}>
          {!call.endedAt && call.state === "open" && <Button variant="secondary" onClick={() => setPhase("prejoin")}>Rejoin</Button>}
          <Button variant="secondary" href="/doctor/queue">
            Back to the queue
          </Button>
        </div>
      </section>
    );
  }

  const local = state.local ?? {};
  const admitted = Boolean(call.admittedAt);
  const waiting = call.waitingSince && !admitted && patient.online;
  const patientGone = admitted && !patient.online;
  const startedAt = admitted ? new Date(call.admittedAt).getTime() : null;

  const placeholder = !admitted ? (
    <div className={styles.waitPanel}>
      <BigInitials name={patient.name} small />
      {waiting ? (
        <>
          <h2>{patient.firstName ?? patient.name} is in the waiting room</h2>
          <p>Waiting {clock(now - new Date(call.waitingSince).getTime())}</p>
          <Button size="lg" iconLeft="check" loading={busy === "admit"} onClick={doAdmit}>
            Admit {patient.firstName ?? patient.name}
          </Button>
        </>
      ) : (
        <>
          <h2>{patient.firstName ?? patient.name} hasn&apos;t joined yet</h2>
          <p>We&apos;ll show them here as soon as they enter the waiting room.{call.late ? ` They know you're running about ${call.late.minutes} min late.` : ""}</p>
          <div className={styles.waitingActions}>
            {[5, 10, 15].map((m) => (
              <Button key={m} size="sm" variant="secondary" onClick={() => late(m)}>
                Running {m} min late
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  return (
    <div className={`${styles.callFrame} ${styles.doctorFrame} ${panel ? styles.withPanel : ""}`}>
      <div className={styles.callMain}>
        <CallTopBar
          title={patient.name}
          subtitle={[patient.age != null && `${patient.age} ${patient.gender ? patient.gender[0].toUpperCase() : ""}`.trim(), call.appointment.service].filter(Boolean).join(" · ")}
          chips={(call.appointment.allergies ?? []).map((a) => (
            <StatusBadge key={a} tone="warning" size="sm" icon="alert">
              {a}
            </StatusBadge>
          ))}
          elapsed={startedAt ? clock(now - startedAt) : null}
          quality={state.quality}
        />
        {call.provider === "preview" && <PreviewNotice who={patient.name} compact />}
        {patientGone && (
          <p className={`${styles.banner} ${styles.bannerAmber}`} role="status">
            <Icon name="alert" size={16} /> {patient.name} disconnected — waiting for them to reconnect.
          </p>
        )}
        <CallStage state={state} me={{ name: call.doctor.name }} other={{ name: patient.name, statusLine: call.provider === "preview" ? `Preview mode — ${patient.name}'s video appears here once the video service is connected.` : `Connecting to ${patient.name}…` }} placeholder={placeholder} frozen={state.reconnecting || patientGone} />
        {state.reconnecting && (
          <div className={styles.reconnect} role="alert">
            <span className={styles.spinner} aria-hidden="true" />
            <strong>Reconnecting…</strong>
            <p>Your connection dropped. Stay here — the patient still sees you&apos;re in the call.</p>
          </div>
        )}
        <CallControls
          items={[
            { key: "mic", icon: local.audioOn ? "mic" : "micOff", label: local.audioOn ? "Mic on" : "Mic off", off: !local.audioOn, onClick: () => engine?.setAudio(!local.audioOn) },
            { key: "cam", icon: local.videoOn ? "video" : "cameraOff", label: local.videoOn ? "Camera on" : "Camera off", off: !local.videoOn, onClick: () => engine?.setVideo(!local.videoOn) },
            { key: "share", icon: "screenShare", label: local.screenOn ? "Stop sharing" : "Share screen", active: local.screenOn, disabled: engine?.provider !== "daily", title: engine?.provider !== "daily" ? "Screen sharing needs the video service" : undefined, onClick: () => engine?.toggleScreen() },
            { key: "chat", icon: "message", label: "Chat", active: panel === "chat", onClick: () => setPanel((p) => (p === "chat" ? null : "chat")) },
            { key: "notes", icon: "doc", label: "Notes", active: panel === "notes", onClick: () => setPanel((p) => (p === "notes" ? null : "notes")) },
            { key: "workspace", icon: "clipboard", label: "Workspace", title: "Open the consultation workspace in a new tab", onClick: () => window.open(`/doctor/consultations/${id}?tab=notes`, "_blank", "noopener") },
            { key: "end", icon: "phoneOff", label: "End", danger: true, onClick: () => (admitted ? setConfirmEnd(true) : end(false)) },
          ]}
        />
      </div>
      {panel && (
        <aside className={`${styles.panel} ${styles.panelDark}`} aria-label="Chat and notes">
          <header className={styles.panelHead}>
            <span className={styles.panelTabs} role="tablist">
              <button type="button" role="tab" aria-selected={panel === "chat"} onClick={() => setPanel("chat")}>
                Chat
              </button>
              <button type="button" role="tab" aria-selected={panel === "notes"} onClick={() => setPanel("notes")}>
                Quick notes
              </button>
            </span>
            <button type="button" className={styles.iconBtnDark} onClick={() => setPanel(null)} aria-label="Close panel">
              <Icon name="x" size={18} />
            </button>
          </header>
          {panel === "chat" ? <CallChat role="doctor" appointmentId={id} otherName={patient.firstName ?? patient.name} dark /> : <NotesPanel appointmentId={id} initial={call.notes} />}
        </aside>
      )}
      <Modal open={confirmEnd} onCancel={() => setConfirmEnd(false)} title="End the call?" footer={null} centered width={420}>
        <p className={styles.modalText}>Ending the call closes it for {patient.name} too. You&apos;ll complete the consultation next.</p>
        <div className={styles.modalActions}>
          <Button block variant="destructive" onClick={() => end(true)}>
            End call for everyone
          </Button>
          <Button block variant="secondary" onClick={() => end(false)}>
            Just leave (patient stays)
          </Button>
        </div>
      </Modal>
    </div>
  );
}
