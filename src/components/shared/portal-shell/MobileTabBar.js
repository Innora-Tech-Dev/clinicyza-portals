"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_TABS } from "@/constants/navigation";
import Icon from "@/ui-components/icons/Icon";
import { usePortal } from "./PortalContext";
import styles from "./portalShell.module.css";

/**
 * Bottom tab bar on phones (≤ 767px).
 * Admin: Home · Chats · Appointments · More. Patient: Home · Appointments · Book (raised) · Messages · Records.
 * The doctor portal uses the slide-in menu instead.
 */
export default function MobileTabBar() {
  const pathname = usePathname();
  const { portal, setMenuOpen, counts } = usePortal();
  const tabs = MOBILE_TABS[portal.key];
  if (!tabs) return null;

  return (
    <nav className={styles.tabBar} aria-label="Main">
      {tabs.map((tab) => {
        const active = tab.href && (pathname === tab.href || pathname.startsWith(`${tab.href}/`));
        const count = tab.badgeKey ? counts[tab.badgeKey] : 0;
        const content = (
          <>
            <span className={styles.tabIcon}>
              <Icon name={tab.icon} size={tab.primary ? 26 : 22} strokeWidth={tab.primary ? 2.2 : 1.75} />
              {count > 0 && <span className={styles.tabCount}>{count}</span>}
            </span>
            <span className={styles.tabLabel}>{tab.label}</span>
          </>
        );
        const className = `${styles.tab} ${active ? styles.tabActive : ""} ${tab.primary ? styles.tabPrimary : ""}`;
        return tab.action === "menu" ? (
          <button key={tab.label} type="button" className={className} onClick={() => setMenuOpen(true)}>
            {content}
          </button>
        ) : (
          <Link key={tab.label} href={tab.href} className={className} aria-current={active ? "page" : undefined}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
