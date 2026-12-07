"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Rate } from "antd";
import { reviewAppointment } from "@/services/appointments";
import { stopStream } from "@/lib/videoEngine";
import { getCall, knock, leaveCall } from "@/services/video";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import CallChat from "./CallChat";
import CallControls from "./CallControls";
import CallStage from "./CallStage";
import CallTopBar from "./CallTopBar";
import PreJoin from "./PreJoin";
import { clock, useEngine, useNow, usePoll } from "./useEngine";
import styles from "./call.module.css";

const TIPS = [
  "Find a quiet, private place with good light on your face.",
  "Write down your questions so you don't forget anything during the call.",
  "Keep your medications and any recent test results nearby.",
  "If the video drops, stay on this screen — you'll reconnect automatically.",
];
const PRESENCE = { prejoin: "prejoin", waiting: "waiting", incall: "in_call" };

/** Patient call (Patient p.18-19): pre-join → waiting room → in call → call ended. */
export default function PatientCall({ id }) {
  const router = useRouter();
  const now = useNow(1000);
  const [call, setCall] = useState(null);
  const [error, setError] = useState(null);
  const [phase, setPhase] = useState("prejoin"); // prejoin | waiting | incall | ended
  const [stream, setStream] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [busy, setBusy] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [tip, setTip] = useState(0);
  const { engine, state } = useEngine(credentials, { stream });

  const refresh = useCallback(async () => {
    try {
      const c = await getCall("patient", id, { presence: PRESENCE[phase] });
      setCall(c);
      setError(null);
      if (c.endedAt && phase === "incall") {
        setCredentials(null);
        setPhase("ended");
      }
      // Admitted while waiting → fetch the room credentials and join.
      if (phase === "waiting" && c.admittedAt && c.state === "open" && !credentials) {
        const withJoin = await getCall("patient", id, { presence: "in_call", join: true });
        if (withJoin.join) {
          setCredentials(withJoin.join);
          setPhase("incall");
        }
      }
    } catch (e) {
      setError(e.message);
    }
  }, [id, phase, credentials]);

  useEffect(() => {
    const t = setTimeout(refresh, 0);
    return () => clearTimeout(t);
  }, [refresh]);
  usePoll(refresh, phase === "ended" ? 30000 : 3000);
  usePoll(useCallback(() => setTip((t) => (t + 1) % TIPS.length), []), 7000, phase === "waiting");

  const enterWaitingRoom = async (s) => {
    setBusy(true);
    try {
      setStream((old) => {
        if (old && old !== s) stopStream(old);
        return s;
      });
      const c = await knock(id);
      setCall(c);
      setPhase("waiting");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const leave = async () => {
    await leaveCall("patient", id).catch(() => null);
    setCredentials(null);
    if (phase === "incall") setPhase("ended");
    else router.push("/patient/appointments");
  };

  if (error && !call) return <Message icon="alert" title="Couldn't open this consultation" text={error} action={<Button href="/patient/appointments">Back to appointments</Button>} />;
  if (!call) return <p className={styles.loading}>Loading your consultation…</p>;

  const doctor = call.doctor;
  if (call.state === "cancelled") return <Message icon="calendar" title="This consultation isn't taking place" text="It was cancelled or marked as missed. Your appointments page has the details." action={<Button href="/patient/appointments">My appointments</Button>} />;
  if (call.state === "closed") return <Message icon="clock" title="This consultation has closed" text="The call window ends one hour after the booked time." action={<Button href="/patient/appointments">My appointments</Button>} />;

  if (phase === "ended" || (call.state === "ended" && phase !== "incall")) return <Ended call={call} id={id} onRejoin={() => setPhase("prejoin")} />;

  if (phase === "prejoin") {
    const opens = new Date(call.opensAt).getTime();
    const early = now < opens;
    return (
      <PreJoin
        name={call.patient.name}
        title="Get ready for your call"
        checklist
        actionLabel={call.admittedAt ? "Rejoin the call" : "Join waiting room"}
        disabledReason={early ? `Waiting room opens in ${clock(opens - now)}` : null}
        busy={busy}
        ping={() => getCall("patient", id)}
        onBack={() => router.push("/patient/appointments")}
        onJoin={enterWaitingRoom}
      />
    );
  }

  if (phase === "waiting") {
    return (
      <section className={styles.waiting} aria-labelledby="waiting-title">
        {call.provider === "preview" && <PreviewNotice who={doctor.name} />}
        <div className={styles.pulse}>
          <Avatar name={doctor.name} size="xl" />
        </div>
        <h1 id="waiting-title" className={styles.waitingTitle}>
          {doctor.name.replace(/^Dr\.\s*/, "Dr. ")} will admit you <em>shortly</em>
        </h1>
        <p className={styles.muted}>
          {call.appointment.service} · {new Date(call.appointment.startsAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: call.appointment.timezone })} · you&apos;re in the waiting room
        </p>
        {call.late && (
          <p className={styles.lateBox} role="status">
            <Icon name="clock" size={18} /> Your doctor is running about {call.late.minutes} minutes late. Please stay on this screen.
          </p>
        )}
        <div className={styles.tipCard}>
          <small>
            Tip {tip + 1} of {TIPS.length}
          </small>
          <p>{TIPS[tip]}</p>
        </div>
        <div className={styles.waitingActions}>
          <Button variant="secondary" onClick={() => setPhase("prejoin")}>
            Check devices
          </Button>
          <Button variant="secondary" onClick={leave}>
            Leave
          </Button>
        </div>
      </section>
    );
  }

  // In call
  const startedAt = call.admittedAt ? new Date(call.admittedAt).getTime() : now;
  const doctorGone = call.doctor.state === "left" || (call.doctor.state !== "in_call" && call.admittedAt && !call.doctor.online);
  const local = state.local ?? {};
  return (
    <div className={`${styles.callFrame} ${chatOpen ? styles.withPanel : ""}`}>
      <div className={styles.callMain}>
        <CallTopBar title={`${call.appointment.service} with ${doctor.name}`} subtitle={`Started ${new Date(startedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}`} elapsed={clock(now - startedAt)} quality={state.quality} />
        {call.provider === "preview" && <PreviewNotice who={doctor.name} compact />}
        {doctorGone && (
          <p className={styles.banner} role="status">
            <Icon name="alert" size={16} /> {doctor.name} lost connection. Stay here — they&apos;ll be back in a moment.
          </p>
        )}
        <CallStage state={state} me={{ name: call.patient.name }} other={{ name: doctor.name, statusLine: call.provider === "preview" ? "Preview mode — the doctor's video appears here once the video service is connected." : "Connecting to your doctor…" }} frozen={state.reconnecting} />
        {state.reconnecting && (
          <div className={styles.reconnect} role="alert">
            <span className={styles.spinner} aria-hidden="true" />
            <strong>Reconnecting…</strong>
            <p>Your connection dropped. Stay here — {doctor.name} can still see you&apos;re in the call.</p>
            <Button block variant="secondary" onClick={() => engine?.setVideo(false)}>
              Switch to audio only
            </Button>
            {call.patient.phoneHint && <small>Still stuck after 1 minute? We&apos;ll call your phone {call.patient.phoneHint}.</small>}
          </div>
        )}
        {state.status === "error" && (
          <p className={styles.banner} role="alert">
            <Icon name="alert" size={16} /> {state.error}
          </p>
        )}
        <CallControls
          items={[
            { key: "mic", icon: local.audioOn ? "mic" : "micOff", label: local.audioOn ? "Mic on" : "Mic off", off: !local.audioOn, onClick: () => engine?.setAudio(!local.audioOn) },
            { key: "cam", icon: local.videoOn ? "video" : "cameraOff", label: local.videoOn ? "Camera on" : "Camera off", off: !local.videoOn, onClick: () => engine?.setVideo(!local.videoOn) },
            { key: "flip", icon: "refresh", label: "Flip", mobileOnly: true, onClick: () => engine?.cycleCamera() },
            { key: "chat", icon: "message", label: "Chat", active: chatOpen, onClick: () => setChatOpen((o) => !o) },
            { key: "end", icon: "phoneOff", label: "Leave", danger: true, onClick: leave },
          ]}
        />
      </div>
      {chatOpen && (
        <aside className={styles.panel} aria-label="Chat">
          <header className={styles.panelHead}>
            <strong>Chat</strong>
            <button type="button" className={styles.iconBtnLight} onClick={() => setChatOpen(false)} aria-label="Close chat">
              <Icon name="x" size={18} />
            </button>
          </header>
          <CallChat role="patient" appointmentId={id} otherName={doctor.name} />
        </aside>
      )}
    </div>
  );
}

function Ended({ call, id, onRejoin }) {
  const [rating, setRating] = useState(0);
  const [sent, setSent] = useState(call.appointment.reviewed);
  const [error, setError] = useState(null);
  const rate = async (value) => {
    setRating(value);
    try {
      await reviewAppointment(id, value);
      setSent(true);
    } catch (e) {
      setError(e.message);
    }
  };
  if (!call.endedAt && call.state === "open") {
    return (
      <Message
        icon="phoneOff"
        title="You left the call"
        text={`${call.doctor.name} may still be waiting for you. You can rejoin until the consultation ends.`}
        action={
          <div className={styles.waitingActions}>
            <Button onClick={onRejoin}>Rejoin the call</Button>
            <Button variant="secondary" href="/patient/appointments">
              My appointments
            </Button>
          </div>
        }
      />
    );
  }
  return (
    <section className={styles.ended} aria-labelledby="ended-title">
      <span className={styles.endedIcon}>
        <Icon name="check" size={40} />
      </span>
      <h1 id="ended-title" className={styles.waitingTitle}>
        Your consultation is <em>complete</em>
      </h1>
      <p className={styles.muted}>Documents will appear in My documents shortly. We&apos;ll let you know when your prescription reaches your pharmacy.</p>
      <div className={styles.rateCard}>
        <strong>How was {call.doctor.name}?</strong>
        {sent ? <p className={styles.muted}>Thanks for your feedback.</p> : <Rate value={rating} onChange={rate} aria-label="Rate your doctor" />}
        {!sent && <small className={styles.muted}>Tap a star · optional</small>}
        {error && <small className={styles.muted}>{error}</small>}
      </div>
      <div className={styles.waitingActions}>
        <Button href="/patient/dashboard">Go to home</Button>
        <Button variant="secondary" href="/patient/appointments">
          My appointments
        </Button>
      </div>
    </section>
  );
}

export function Message({ icon, title, text, action }) {
  return (
    <section className={styles.message}>
      <Icon name={icon} size={32} />
      <h1>{title}</h1>
      <p>{text}</p>
      {action}
    </section>
  );
}

export function PreviewNotice({ who, compact = false }) {
  return (
    <p className={`${styles.preview_notice} ${compact ? styles.previewCompact : ""}`} role="note">
      <Icon name="info" size={16} /> Preview mode: the video service isn&apos;t connected yet, so {who} can&apos;t see or hear you. Everything else works.
    </p>
  );
}
