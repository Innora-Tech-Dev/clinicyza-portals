"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clock, useNow, usePoll } from "@/components/shared/call/useEngine";
import { upcomingCall } from "@/services/video";
import UpcomingSessionToast from "@/ui-components/clinical/UpcomingSessionToast";
import styles from "./callAlerts.module.css";

const SHOW_BEFORE_MS = 5 * 60_000;

/** Doctor's "Starts in 04:52" toast 5 min before a consultation, or when the patient is waiting (spec M7). */
export default function SessionToast() {
  const router = useRouter();
  const now = useNow(1000);
  const [call, setCall] = useState(null);
  const [dismissed, setDismissed] = useState(null);
  const load = useCallback(() => upcomingCall("doctor").then(setCall).catch(() => {}), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  usePoll(load, 15_000);
  if (!call || call.status !== "CONFIRMED" || dismissed === call.id) return null;
  const left = new Date(call.startsAt).getTime() - now;
  if (left > SHOW_BEFORE_MS && !call.patientWaiting) return null;
  return (
    <div className={styles.toastWrap} data-testid="session-toast">
      <button type="button" className={styles.toastClose} onClick={() => setDismissed(call.id)} aria-label="Dismiss">
        ×
      </button>
      <UpcomingSessionToast
        patient={call.with}
        detail={call.patientWaiting ? `${call.service} · in the waiting room` : call.service}
        startsIn={left > 0 ? clock(left) : "Now"}
        allergies={call.allergies}
        onOpen={() => router.push("/doctor/queue")}
        onJoin={() => router.push(`/doctor/call/${call.id}`)}
      />
    </div>
  );
}
