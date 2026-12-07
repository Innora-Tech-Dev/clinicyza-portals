"use client";

import { useState } from "react";
import Icon from "@/ui-components/icons/Icon";
import styles from "./shell.module.css";

/**
 * Notifications dropdown content (Admin p.7, Doctor p.4, Patient p.9).
 * @param {{id,title,description?,time,icon,tone?,unread?,category?}[]} items
 *        tone: "lavender" | "success" | "warning" | "danger" | "info" | "navy"
 * @param {string[]|null} filters  e.g. ["All", "Mentions", "System"] — matches item.category
 */
export default function NotificationList({ items = [], filters, onMarkAllRead, viewAllHref, onOpen }) {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? items : items.filter((n) => n.category === filter);

  return (
    <div className={styles.notifications}>
      <div className={styles.notificationsHead}>
        <p className={styles.notificationsTitle}>Notifications</p>
        {items.some((n) => n.unread) && (
          <button type="button" className={styles.linkButton} onClick={onMarkAllRead}>
            Mark all read
          </button>
        )}
      </div>

      {filters && items.length > 0 && (
        <div className={styles.chipRow} role="tablist" aria-label="Filter notifications">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`${styles.chip} ${filter === f ? styles.chipActive : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "All" ? `All · ${items.length}` : f}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className={styles.notificationsEmpty}>
          <span className={styles.emptyIcon}>
            <Icon name="bell" size={22} />
          </span>
          <p className={styles.emptyTitle}>You’re all caught up</p>
          <p className={styles.emptyText}>New bookings, messages and alerts will appear here.</p>
        </div>
      ) : (
        <ul className={styles.notificationItems}>
          {visible.map((n) => (
            <li key={n.id} className={styles.notificationItem} onClick={onOpen ? () => onOpen(n) : undefined} onKeyDown={onOpen ? (e) => e.key === "Enter" && onOpen(n) : undefined} tabIndex={onOpen ? 0 : undefined} role={onOpen ? "button" : undefined} style={onOpen ? { cursor: "pointer" } : undefined}>
              <span className={`${styles.notificationIcon} ${styles[`tone_${n.tone ?? "lavender"}`]}`}>
                <Icon name={n.icon ?? "bell"} size={18} />
              </span>
              <span className={styles.notificationText}>
                <span className={styles.notificationTitle}>{n.title}</span>
                {n.description && <span className={styles.notificationDescription}>{n.description}</span>}
                <span className={styles.notificationTime}>{n.time}</span>
              </span>
              {n.unread && <span className={styles.unreadDot} aria-label="Unread" />}
            </li>
          ))}
        </ul>
      )}

      {viewAllHref && items.length > 0 && (
        <a href={viewAllHref} className={styles.viewAll}>
          View all notifications
        </a>
      )}
    </div>
  );
}
