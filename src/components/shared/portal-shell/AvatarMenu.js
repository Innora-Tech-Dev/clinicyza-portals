"use client";

import { Dropdown } from "antd";
import { useRouter } from "next/navigation";
import Icon from "@/ui-components/icons/Icon";
import { initials } from "./PortalSidebar";
import { usePortal } from "./PortalContext";
import styles from "./portalShell.module.css";

const DEFAULT_ITEMS = {
  admin: [{ label: "System settings", href: "/admin/settings", icon: "settings" }],
  doctor: [
    { label: "My profile", href: "/doctor/profile", icon: "userCircle" },
    { label: "Settings", href: "/doctor/settings", icon: "settings" },
  ],
  patient: [
    { label: "My profile", href: "/patient/profile", icon: "userCircle" },
    { label: "Settings", href: "/patient/settings", icon: "settings" },
  ],
};

/** Avatar button + menu (Doctor p.4, Patient p.9): name, links, sign out. */
export default function AvatarMenu({ items }) {
  const router = useRouter();
  const { portal, user, signOut } = usePortal();
  const links = items ?? DEFAULT_ITEMS[portal.key];

  const menu = {
    items: [
      {
        key: "header",
        disabled: true,
        label: (
          <span className={styles.avatarMenuHeader}>
            <span className={styles.avatarMenuName}>{user?.name}</span>
            <span className={styles.avatarMenuEmail}>{user?.email}</span>
          </span>
        ),
      },
      { type: "divider" },
      ...links.map((l) => ({
        key: l.href,
        label: (
          <span className={styles.menuRow}>
            <Icon name={l.icon} size={18} />
            {l.label}
          </span>
        ),
      })),
      { type: "divider" },
      {
        key: "logout",
        danger: true,
        label: (
          <span className={styles.menuRow}>
            <Icon name="logout" size={18} />
            Log out
          </span>
        ),
      },
    ],
    onClick: ({ key }) => (key === "logout" ? signOut() : router.push(key)),
  };

  return (
    <Dropdown menu={menu} trigger={["click"]} placement="bottomRight" classNames={{ root: styles.dropdown }}>
      <button type="button" className={styles.avatarButton} aria-label="Account menu">
        {initials(user?.name)}
      </button>
    </Dropdown>
  );
}
