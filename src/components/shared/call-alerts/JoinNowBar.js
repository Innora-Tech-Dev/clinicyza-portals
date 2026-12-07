"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { clock, useNow, usePoll } from "@/components/shared/call/useEngine";
import { upcomingCall } from "@/services/video";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import styles from "./callAlerts.module.css";

/** "Join now" bar across the patient portal (spec M7) from 30 min before until the call ends. */
export default function JoinNowBar() {
  const pathname = usePathname();
  const now = useNow(1000);
  const [call, setCall] = useState(null);
  const load = useCallback(() => upcomingCall("patient").then(setCall).catch(() => {}), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  usePoll(load, 30_000);
  if (!call) return null;
  const opens = new Date(call.opensAt).getTime();
  const open = now >= opens;
  const time = new Date(call.startsAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  return (
    <div className={styles.joinBar} role="status" data-testid="join-now-bar">
      <Icon name="video" size={18} />
      <span>
        {call.status === "IN_SESSION" ? (
          <>
            <strong>Your consultation with {call.with} is in progress.</strong> Rejoin if you got disconnected.
          </>
        ) : (
          <>
            <strong>
              {call.service} with {call.with} at {time}.
            </strong>{" "}
            {open ? "The waiting room is open." : `The waiting room opens in ${clock(opens - now)}.`}
          </>
        )}
      </span>
      <Button size="sm" variant={open ? "primary" : "secondary"} href={`/patient/call/${call.id}`} disabled={!open && !pathname.includes("/call/")}>
        {open ? "Join now" : "Get ready"}
      </Button>
    </div>
  );
}
