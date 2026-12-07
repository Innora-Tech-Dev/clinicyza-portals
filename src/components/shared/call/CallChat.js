"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callMessages, sendCallMessage } from "@/services/video";
import Icon from "@/ui-components/icons/Icon";
import styles from "./call.module.css";

const DISCLOSURE = {
  patient: "A Clinicyza care-team member may read this conversation to keep your care safe.",
  doctor: "Clinicyza Admin is part of this conversation.",
  admin: "Messages you send appear as “Clinicyza Care Team” to the doctor and patient.",
};

/** In-call chat (Patient p.18 drawer, Doctor p.17 side panel), refreshed every 3 s. */
export default function CallChat({ role, appointmentId, otherName, dark = false }) {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const last = useRef(null);
  const list = useRef(null);

  const load = useCallback(async () => {
    try {
      const { items: more } = await callMessages(role, appointmentId, last.current);
      if (more.length) {
        last.current = more.at(-1).at;
        setItems((x) => [...x, ...more.filter((m) => !x.some((y) => y.id === m.id))]);
      }
    } catch {
      /* next poll retries */
    }
  }, [role, appointmentId]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const id = setInterval(load, 3000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [items.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    setError(null);
    try {
      const m = await sendCallMessage(role, appointmentId, text.trim());
      last.current = m.at;
      setItems((x) => [...x, m]);
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`${styles.chat} ${dark ? styles.chatDark : ""}`}>
      <p className={styles.disclosure}>
        <Icon name="shield" size={14} /> {DISCLOSURE[role]}
      </p>
      <ol className={styles.messages} ref={list} aria-live="polite">
        {!items.length && <li className={styles.emptyChat}>No messages yet. Share a link or ask a question — it stays with this consultation.</li>}
        {items.map((m) => (
          <li key={m.id} className={`${styles.bubble} ${m.mine ? styles.mine : ""} ${m.role === "admin" ? styles.careTeam : ""}`}>
            {!m.mine && <small className={styles.sender}>{m.name}</small>}
            <span>{m.text}</span>
            <time className="tabular">{new Date(m.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}</time>
          </li>
        ))}
      </ol>
      <form className={styles.composer} onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${otherName}…`} aria-label="Message" maxLength={2000} />
        <button type="submit" disabled={sending || !text.trim()} aria-label="Send">
          <Icon name="send" size={18} />
        </button>
      </form>
      {error && <p className={styles.chatError}>{error}</p>}
      {role === "patient" && <p className={styles.emergency}>Not for emergencies — call 112.</p>}
    </div>
  );
}
