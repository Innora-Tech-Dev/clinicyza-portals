"use client";

import { useState } from "react";
import { Popover } from "antd";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import Icon from "@/ui-components/icons/Icon";
import NotificationList from "@/ui-components/shell/NotificationList";
import { usePortal } from "./PortalContext";
import styles from "./portalShell.module.css";

const FILTERS = {
  admin: null,
  doctor: ["All", "Bookings", "Messages", "Repeat Rx"],
  patient: null,
};
const ICON = { Bookings: ["calendar", "lavender"], Documents: ["doc", "success"], Messages: ["message", "info"], "Repeat Rx": ["repeat", "lavender"], Payments: ["euro", "success"], Announcements: ["megaphone", "navy"], Account: ["user", "lavender"] };

/** Bell + notifications dropdown (Admin p.7, Doctor p.4, Patient p.9) — in-app notifications (M11). */
export default function NotificationsMenu() {
  const router = useRouter();
  const { portal, notifications, refreshNotifications } = usePortal();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => n.unread).length;
  const items = notifications.map((n) => ({ id: n.id, title: n.title, description: n.body, time: timeAgo(n.createdAt), unread: n.unread, category: n.category, icon: ICON[n.category]?.[0] ?? "bell", tone: ICON[n.category]?.[1], link: n.link }));
  const markAll = () => apiRequest(`/${portal.key}/notifications/all/read`, { role: portal.key, method: "POST" }).then(refreshNotifications).catch(() => {});
  const openItem = (n) => {
    apiRequest(`/${portal.key}/notifications/${n.id}/read`, { role: portal.key, method: "POST" }).then(refreshNotifications).catch(() => {});
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <Popover
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      arrow={false}
      classNames={{ root: styles.popover }}
      content={<NotificationList items={items} filters={FILTERS[portal.key]} onMarkAllRead={markAll} onOpen={openItem} />}
    >
      <button type="button" className={styles.iconAction} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Icon name="bell" size={20} />
        {unread > 0 && <span className={styles.iconCount}>{unread}</span>}
      </button>
    </Popover>
  );
}
