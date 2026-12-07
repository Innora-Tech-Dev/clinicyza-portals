"use client";

import { useEffect, useRef, useState } from "react";
import { saveNotes } from "@/services/video";
import styles from "./call.module.css";

/** Doctor's quick notes during the call (Doctor p.17), saved automatically. Private to the doctor and admins. */
export default function NotesPanel({ appointmentId, initial = "" }) {
  const [notes, setNotes] = useState(initial);
  const [status, setStatus] = useState("Saved");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    const t = setTimeout(() => {
      setStatus("Saving…");
      saveNotes(appointmentId, notes)
        .then(() => setStatus("Saved"))
        .catch(() => setStatus("Not saved — check your connection"));
    }, 800);
    return () => clearTimeout(t);
  }, [notes, appointmentId]);
  return (
    <div className={styles.notes}>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Symptoms, findings, plan… (only you and the care team see these)" aria-label="Quick notes" maxLength={5000} />
      <small role="status">{status}</small>
    </div>
  );
}
