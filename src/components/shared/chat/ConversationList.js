"use client";

import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import styles from "./inbox.module.css";

const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  return m < 1 ? "now" : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** Conversation list rows (who, last message, unread, flags). `show` = which side's name to show. */
export default function ConversationList({ items, active, onOpen, show = "doctor", admin = false }) {
  return (
    <ul className={styles.list}>
      {items.map((c) => {
        const who = show === "both" ? `${c.patient.name} · ${c.doctor.name}` : c[show].name;
        return (
          <li key={c.id}>
            <button type="button" className={`${styles.conv} ${c.id === active ? styles.convOn : ""}`} onClick={() => onOpen(c.id)}>
              <Avatar name={show === "both" ? c.patient.name : c[show].name} size="sm" online={show !== "both" && c[show].online} />
              <span>
                <strong>
                  {c.pinned ? "📌 " : ""}
                  {who}
                </strong>
                <small>{c.lastMessage?.text ?? ""}</small>
                {admin && c.flagged && <span className={styles.flag}>⚑ {c.flagReasons.join(", ") || "Flagged"}</span>}
                {admin && c.locked && <span className={styles.flag}> 🔒 Locked</span>}
              </span>
              <span>
                <small>{ago(c.lastMessageAt)}</small>
                {c.unread > 0 && <span className={styles.badge}>{c.unread}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
