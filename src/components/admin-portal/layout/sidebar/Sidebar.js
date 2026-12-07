"use client";

import { Tooltip } from "antd";
import PortalSidebar from "@/components/shared/portal-shell/PortalSidebar";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import Icon from "@/ui-components/icons/Icon";
import styles from "@/components/shared/portal-shell/portalShell.module.css";

/** Search button at the top of the admin sidebar (Admin p.2) — opens the ⌘K palette. */
function SidebarSearch() {
  const { openPalette, collapsed, menuOpen } = usePortal();
  const rail = collapsed && !menuOpen;
  return (
    <Tooltip title={rail ? "Search ⌘K" : null} placement="right">
      <button type="button" className={styles.sidebarSearch} onClick={openPalette} aria-label="Search (⌘K)">
        <Icon name="search" size={18} />
        {!rail && <span>Search</span>}
        {!rail && <kbd>⌘K</kbd>}
      </button>
    </Tooltip>
  );
}

/** Admin "Control Center" sidebar — navy, grouped navigation from constants/navigation.js. */
export default function Sidebar() {
  return <PortalSidebar label="Control Center" top={<SidebarSearch />} />;
}
