"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip } from "antd";
import { NAVIGATION } from "@/constants/navigation";
import { SITE } from "@/constants/constants";
import Icon from "@/ui-components/icons/Icon";
import { usePortal } from "./PortalContext";
import styles from "./portalShell.module.css";

const isActive = (pathname, href) => pathname === href || pathname.startsWith(`${href}/`);

function Badge({ value }) {
  if (!value) return null;
  return <span className={styles.navBadge}>{value > 99 ? "99+" : value}</span>;
}

/** One sidebar entry; groups with children expand in place (Admin p.4 "Physical clinic"). */
function NavItem({ item, pathname, collapsed, counts, onNavigate }) {
  const childActive = item.children?.some((c) => isActive(pathname, c.href));
  const selfActive = !item.children && isActive(pathname, item.href);
  const [open, setOpen] = useState(childActive);
  const expanded = open || childActive;
  const count = item.badgeKey ? counts[item.badgeKey] : 0;

  const inner = (
    <>
      <Icon name={item.icon} size={20} className={styles.navIcon} />
      <span className={styles.navLabel}>{item.label}</span>
      {!collapsed && <Badge value={count} />}
      {collapsed && count > 0 && <span className={styles.navDot}>{count}</span>}
      {item.children && !collapsed && (
        <Icon name={expanded ? "chevronUp" : "down"} size={16} className={styles.navChevron} />
      )}
    </>
  );

  const className = `${styles.navLink} ${selfActive || (childActive && collapsed) ? styles.navActive : ""} ${
    childActive && !collapsed ? styles.navParentActive : ""
  }`;

  // Collapsed rail: every entry is a link (groups go to their first page) with a tooltip label.
  if (collapsed || !item.children) {
    const href = item.children ? item.children[0].href : item.href;
    return (
      <li>
        <Tooltip title={collapsed ? item.label : null} placement="right">
          <Link
            href={href}
            className={className}
            aria-current={selfActive ? "page" : undefined}
            aria-label={collapsed ? item.label : undefined}
            onClick={onNavigate}
          >
            {inner}
          </Link>
        </Tooltip>
      </li>
    );
  }

  return (
    <li>
      <button type="button" className={className} aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
        {inner}
      </button>
      {expanded && (
        <ul className={styles.subNav}>
          {item.children.map((child) => {
            const active = isActive(pathname, child.href);
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  className={`${styles.subNavLink} ${active ? styles.subNavActive : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                >
                  {child.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

/**
 * Sidebar shared by all portals. Navy for admin & doctor, white for patient (spec §2).
 * Items come from constants/navigation.js. Collapses to a 76px icon rail.
 *
 * @param {ReactNode} top     under the brand (search button, availability card, Book button)
 * @param {ReactNode} footer  above the user card (e.g. patient emergency line)
 * @param {string}    label   portal label under the wordmark ("Control Center")
 */
export default function PortalSidebar({ top, footer, label }) {
  const pathname = usePathname();
  const { portal, user, signOut, signingOut, menuOpen, setMenuOpen, collapsed, setCollapsed, counts, can } = usePortal();
  // Hide what this admin's role can't open (spec M2 RBAC); groups with nothing left disappear.
  const groups = NAVIGATION[portal.key]
    .map((g) => ({ ...g, items: g.items.filter((i) => can(i.permission)) }))
    .filter((g) => g.items.length);
  const railMode = collapsed && !menuOpen; // the mobile drawer is always full width

  return (
    <aside
      className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""} ${railMode ? styles.sidebarRail : ""}`}
      aria-label={`${portal.label} navigation`}
    >
      <div className={styles.brandRow}>
        <Link href={portal.dashboardPath} className={styles.brand} aria-label={`${SITE.name} ${label}`}>
          <span className={styles.brandMark}>
            <Icon name="logo" size={20} strokeWidth={2} />
          </span>
          {!railMode && (
            <span className={styles.brandText}>
              <span className={styles.brandName}>{SITE.name}</span>
              <span className={styles.brandLabel}>{label}</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          className={styles.collapseButton}
          onClick={() => (menuOpen ? setMenuOpen(false) : setCollapsed(!collapsed))}
          aria-label={menuOpen ? "Close menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={menuOpen ? undefined : collapsed}
        >
          <Icon name={menuOpen ? "x" : collapsed ? "right" : "left"} size={16} strokeWidth={2} />
        </button>
      </div>

      {top && <div className={styles.sidebarTopSlot}>{top}</div>}

      <nav className={styles.navScroll}>
        {groups.map((group) => (
          <div key={group.title} className={styles.navGroup}>
            {railMode ? <hr className={styles.railDivider} /> : <p className={styles.navGroupTitle}>{group.title}</p>}
            <ul className={styles.nav}>
              {group.items.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  collapsed={railMode}
                  counts={counts}
                  onNavigate={() => setMenuOpen(false)}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={styles.sidebarBottom}>
        {!railMode && footer}
        <div className={styles.userCard}>
          <span className={styles.userAvatar} aria-hidden="true">
            {initials(user?.name)}
          </span>
          {!railMode && (
            <span className={styles.userText}>
              <span className={styles.userName}>{user?.name ?? "Loading…"}</span>
              <span className={styles.userRole}>{user?.adminRoleName ?? roleLabel(portal.key)}</span>
            </span>
          )}
          {!railMode && (
            <span className={styles.userActions}>
              <Tooltip title="Settings">
                <Link href={settingsHref(portal.key)} className={styles.userAction} aria-label="Settings">
                  <Icon name="sliders" size={18} />
                </Link>
              </Tooltip>
              <Tooltip title="Sign out">
                <button
                  type="button"
                  className={styles.userAction}
                  onClick={signOut}
                  disabled={signingOut}
                  aria-label="Sign out"
                >
                  <Icon name="logout" size={18} />
                </button>
              </Tooltip>
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}

export const initials = (name = "") =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "…";

const roleLabel = (key) => ({ admin: "Admin", doctor: "Doctor", patient: "Patient" })[key];
const settingsHref = (key) => ({ admin: "/admin/settings", doctor: "/doctor/settings", patient: "/patient/settings" })[key];
