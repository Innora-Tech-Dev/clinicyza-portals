"use client";

import PortalNavbar from "@/components/shared/portal-shell/PortalNavbar";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";

/** "+ Create ▾" menu (Admin p.3). Targets open their screens as each milestone lands. */
const CREATE_MENU = [
  { label: "Appointment", href: "/admin/appointments", permission: "appointments" },
  { label: "Coupon", href: "/admin/coupons", permission: "coupons" },
  { label: "Blog post", href: "/admin/blogs", permission: "website_content" },
  { label: "Broadcast notification", href: "/admin/notifications", permission: "notifications" },
  { label: "Invite admin user", href: "/admin/admin-users", permission: "admin_users" },
];

/** Admin top bar — breadcrumb + title, ⌘K search, Create, notifications, chats, avatar. */
export default function Navbar() {
  const { can } = usePortal();
  return (
    <PortalNavbar
      search
      createMenu={CREATE_MENU.filter((item) => can(item.permission))}
      chatHref={can("chat:read") ? "/admin/chat-monitor" : undefined}
    />
  );
}
