"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { breadcrumbFor, findNavPage } from "@/constants/navigation";
import Icon from "@/ui-components/icons/Icon";
import AvatarMenu from "./AvatarMenu";
import CreateMenu from "./CreateMenu";
import NotificationsMenu from "./NotificationsMenu";
import { usePortal } from "./PortalContext";
import styles from "./portalShell.module.css";

/**
 * Top bar shared by all portals (Admin p.3, Doctor p.3, Patient p.9):
 * breadcrumb + page title · search (⌘K) · Create/New menu · notifications · chat · avatar menu.
 * The language selector is hidden while translations are out of scope (docs/DECISIONS.md).
 *
 * @param {{label,href?,shortcut?,onSelect?}[]} createMenu  items of the "+ Create ▾" / "New ▾" button
 * @param {string}  createLabel
 * @param {boolean} search      show the search field that opens the command palette
 * @param {string}  chatHref    show a chat icon linking here
 * @param {{label,href}[]} avatarItems  extra avatar-menu entries
 */
export default function PortalNavbar({ createMenu, createLabel = "Create", search = false, chatHref, avatarItems, title }) {
  const pathname = usePathname();
  const { portal, menuOpen, setMenuOpen, openPalette, counts, realtime } = usePortal();
  const page = findNavPage(portal.key, pathname);
  const crumbs = breadcrumbFor(page);
  const heading = title ?? page?.label ?? portal.label;

  return (
    <header className={styles.navbar}>
      <div className={styles.navbarLeft}>
        <button
          type="button"
          className={styles.menuButton}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon name={menuOpen ? "x" : "menu"} size={22} />
        </button>
        <div className={styles.titleBlock}>
          {crumbs.length > 1 && (
            <nav aria-label="Breadcrumb" className={styles.crumbs}>
              {crumbs.slice(0, -1).join(" / ")}
            </nav>
          )}
          <h1 className={styles.pageTitle}>{heading}</h1>
        </div>
      </div>

      <div className={styles.navbarRight}>
        {realtime.status !== "off" && (
          <span
            className={`${styles.liveStatus} ${realtime.status === "live" ? styles.liveOn : ""}`}
            role="status"
            title={realtime.status === "live" ? "Live updates on" : "Reconnecting to live updates…"}
          >
            <span className={styles.liveDot} aria-hidden="true" />
            {realtime.status === "live" ? "Live" : "Reconnecting"}
          </span>
        )}

        {search && openPalette && (
          <button type="button" className={styles.searchTrigger} onClick={openPalette}>
            <Icon name="search" size={18} />
            <span className={styles.searchText}>Search patients, doctors, APT IDs…</span>
            <kbd className={styles.kbd}>⌘K</kbd>
          </button>
        )}
        {search && openPalette && (
          <button type="button" className={`${styles.iconAction} ${styles.searchIconOnly}`} onClick={openPalette} aria-label="Search">
            <Icon name="search" size={20} />
          </button>
        )}

        {createMenu?.length > 0 && <CreateMenu label={createLabel} items={createMenu} />}

        <NotificationsMenu />

        {chatHref && (
          <Link href={chatHref} className={`${styles.iconAction} ${styles.hideOnPhone}`} aria-label="Chats">
            <Icon name="message" size={20} />
            {counts.flaggedChats > 0 && <span className={styles.iconCount}>{counts.flaggedChats}</span>}
          </Link>
        )}

        <AvatarMenu items={avatarItems} />
      </div>
    </header>
  );
}
