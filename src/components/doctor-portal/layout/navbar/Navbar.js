"use client";

import PortalNavbar from "@/components/shared/portal-shell/PortalNavbar";

/** "New ▾" quick action (Doctor p.4). The document builders arrive with the clinical workspace milestone. */
const NEW_MENU = [
  { label: "Prescription", href: "/doctor/prescriptions", shortcut: "N" },
  { label: "Medical certificate", href: "/doctor/certificates" },
  { label: "Sick note", href: "/doctor/medical-leave" },
  { label: "Referral letter", href: "/doctor/referrals" },
  { label: "Lab order", href: "/doctor/lab-orders" },
];

const AVATAR_ITEMS = [
  { label: "My profile", href: "/doctor/profile", icon: "userCircle" },
  { label: "Settings", href: "/doctor/settings", icon: "settings" },
];

/** Doctor top bar — title, ⌘K search, "New" menu, notifications, avatar. */
export default function Navbar() {
  return <PortalNavbar search createLabel="New" createMenu={NEW_MENU} avatarItems={AVATAR_ITEMS} />;
}
