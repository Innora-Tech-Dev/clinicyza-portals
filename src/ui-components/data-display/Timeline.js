import { Avatar } from "./AvatarNameCell";
import styles from "./dataDisplay.module.css";

/**
 * Timeline (Admin p.1 "Booked · paid €45.00 / Reminder sent / Patient joined call / Documents sent").
 * items: [{ title, time, detail?, state: "done" | "current" | "pending" | "success" | "warning" }]
 */
export default function Timeline({ items }) {
  return (
    <ol className={styles.timeline}>
      {items.map((item, i) => (
        <li key={`${item.title}-${i}`} className={`${styles.timelineItem} ${styles[`tl_${item.state ?? "done"}`]}`}>
          <span className={styles.timelineDot} aria-hidden="true" />
          <span className={styles.timelineText}>
            <span className={styles.timelineTitle}>{item.title}</span>
            {item.detail && <span className={styles.timelineDetail}>{item.detail}</span>}
            {item.time && <time className={styles.timelineTime}>{item.time}</time>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Audit / moderation log row (Admin p.1 "Sofia R. hid a message in Bellini ↔ Conti · Reason… · IP"). */
export function AuditRow({ actor, action, target, reason, ip, time }) {
  return (
    <div className={styles.auditRow}>
      <Avatar name={actor} size="sm" />
      <span className={styles.auditText}>
        <span>
          <strong>{actor}</strong> {action} {target && <strong>{target}</strong>}
        </span>
        {(reason || ip) && <span className={styles.auditMeta}>{[reason && `Reason: ${reason}`, ip && `IP ${ip}`].filter(Boolean).join(" · ")}</span>}
      </span>
      <time className={`${styles.auditTime} tabular`}>{time}</time>
    </div>
  );
}
