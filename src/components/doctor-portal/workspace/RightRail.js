"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import ChatThread from "@/components/shared/chat/ChatThread";
import { appointmentConversation, saveConsultationNote } from "@/services/clinical";
import { admit, getCall } from "@/services/video";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Checkbox from "@/ui-components/inputs/Checkbox";
import Icon from "@/ui-components/icons/Icon";
import styles from "./workspace.module.css";

/**
 * Right rail (Doctor p.10): call status with Admit / Join, patient chat (M10), session guidelines.
 * The video itself runs on the call screen — the rail shows who is where and links to it (DECISIONS #72).
 */
export default function RightRail({ ws, id, onChanged }) {
  const { message } = App.useApp();
  const [call, setCall] = useState(ws.call);
  const [checked, setChecked] = useState(ws.note?.checklist ?? []);
  const [chatId, setChatId] = useState(null);
  useEffect(() => {
    appointmentConversation("doctor", id).then((r) => setChatId(r.id)).catch(() => {});
  }, [id]);
  const live = ["CONFIRMED", "IN_SESSION"].includes(ws.appointment.status) && ws.appointment.mode === "video";

  const poll = useCallback(() => {
    getCall("doctor", id)
      .then((c) => setCall({ waiting: Boolean(c.waitingSince) && !c.admittedAt && c.patient.online, admittedAt: c.admittedAt, endedAt: c.endedAt, patientOnline: c.patient.online, doctorOnline: c.doctor.online, state: c.state }))
      .catch(() => {});
  }, [id]);
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(poll, 5000);
    return () => clearInterval(t);
  }, [live, poll]);

  const doAdmit = async () => {
    try {
      await admit(id);
      message.success("Patient admitted — join the call to start");
      poll();
      onChanged();
    } catch (e) {
      message.error(e.message);
    }
  };
  const toggle = (key) => {
    const next = checked.includes(key) ? checked.filter((k) => k !== key) : [...checked, key];
    setChecked(next);
    saveConsultationNote(id, { checklist: next }).catch(() => message.error("Couldn't save the checklist"));
  };

  const p = ws.patient;
  return (
    <aside className={styles.rail} aria-label="Call, chat and guidelines">
      {ws.appointment.mode === "video" && (
        <section className={styles.card} aria-labelledby="rail-video">
          <h2 id="rail-video" className={styles.cardTitle}>
            Video call
          </h2>
          <div className={styles.videoBox}>
            <Avatar name={p.name} size="xl" />
            <strong>{p.name}</strong>
            <small>
              {call.endedAt ? "Call ended" : call.admittedAt ? (call.patientOnline ? "In the call" : "Admitted · not connected right now") : call.waiting ? "Patient is in the waiting room" : "Not in the waiting room yet"}
            </small>
          </div>
          {live && !call.endedAt && (
            <div className={styles.callActions}>
              {call.waiting && !call.admittedAt && (
                <div className={styles.waitingNote}>
                  <span>“Patient is in the waiting room”</span>
                  <Button size="sm" onClick={doAdmit}>
                    Admit
                  </Button>
                </div>
              )}
              <Button block variant="soft" href={`/doctor/call/${id}`} iconLeft="video">
                {call.doctorOnline ? "Back to the call" : "Join meeting"}
              </Button>
            </div>
          )}
        </section>
      )}

      <section className={styles.card} aria-labelledby="rail-chat">
        <div className={styles.cardHead}>
          <h2 id="rail-chat" className={styles.cardTitle}>
            Patient chat
          </h2>
          {chatId && (
            <a className={styles.link} href={`/doctor/chats?c=${chatId}`}>
              Open in inbox
            </a>
          )}
        </div>
        {chatId ? <ChatThread role="doctor" conversationId={chatId} compact /> : <p className={styles.muted}>Chat opens once the booking is confirmed.</p>}
      </section>

      <section className={styles.card} aria-labelledby="rail-guide">
        <div className={styles.cardHead}>
          <h2 id="rail-guide" className={styles.cardTitle}>
            Session guidelines
          </h2>
          <span className={styles.muted}>
            {checked.length} / {ws.guidelines.length}
          </span>
        </div>
        <div className={styles.checklist}>
          {ws.guidelines.map((g) => (
            <Checkbox key={g.key} checked={checked.includes(g.key)} onChange={() => toggle(g.key)} disabled={!ws.editable}>
              {g.label}
              {g.key === "allergies" && p.allergies.length > 0 && <span className={styles.warnText}> — {p.allergies.join(", ")}</span>}
            </Checkbox>
          ))}
        </div>
      </section>
    </aside>
  );
}
