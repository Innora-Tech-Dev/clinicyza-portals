import Icon from "@/ui-components/icons/Icon";
import styles from "./chat.module.css";

/**
 * Chat bubble (Doctor p.1, Patient p.2, Admin p.10).
 *  - mine: right-aligned lavender bubble (the viewer's own messages)
 *  - other: left-aligned white bubble
 *  - admin messages are a full-width outlined card: "Clinicyza Care Team · Sofia R." (spec §3.5)
 *
 * @param {"patient"|"doctor"|"admin"} from
 */
export default function ChatMessage({ from, mine = false, author, time, edited, read, hidden, children }) {
  if (from === "admin") {
    return (
      <div className={styles.admin}>
        <Icon name="shieldPlain" size={20} />
        <div>
          <p className={styles.adminAuthor}>Clinicyza Care Team · {author}</p>
          <p className={styles.adminText}>{children}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={`${styles.row} ${mine ? styles.rowMine : ""}`}>
      <div className={`${styles.bubble} ${mine ? styles.mine : styles.other} ${hidden ? styles.hidden : ""}`}>
        <p className={styles.text}>{hidden ? "Message removed by Clinicyza" : children}</p>
        <p className={styles.meta}>
          {[!mine && author, time, edited && "edited"].filter(Boolean).join(" · ")}
          {mine && read && (
            <span className={styles.read}>
              {" "}· Read <Icon name="check" size={12} strokeWidth={2.5} />
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/** System separator ("Prescription sent · 30 Oct", "Consultation completed · 30 Oct"). */
export function ChatSeparator({ children, tone }) {
  return (
    <div className={`${styles.separator} ${tone === "success" ? styles.separatorSuccess : ""}`} role="separator">
      <span>{children}</span>
    </div>
  );
}

/** Shared clinical document card inside a thread ("Prescription · RX-88213 · View"). */
export function ChatDocument({ title, detail, onView, mine = false }) {
  return (
    <div className={`${styles.row} ${mine ? styles.rowMine : ""}`}>
      <div className={styles.docCard}>
        <span className={styles.docIcon}>
          <Icon name="doc" size={18} />
        </span>
        <span className={styles.docText}>
          <strong>{title}</strong>
          <small>{detail}</small>
        </span>
        <button type="button" className={styles.docView} onClick={onView}>
          View
        </button>
      </div>
    </div>
  );
}

/** "•••" typing indicator. */
export function TypingIndicator({ name }) {
  return (
    <div className={styles.row} aria-live="polite">
      <span className={styles.typing} aria-label={`${name ?? "Someone"} is typing`}>
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
