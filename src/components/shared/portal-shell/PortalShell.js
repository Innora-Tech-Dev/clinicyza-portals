"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest, isAuthError } from "@/lib/api";
import { useRealtime } from "@/lib/useRealtime";
import { getMe, logout } from "@/services/auth";
import { getPublicSettings } from "@/services/settings";
import MaintenanceBanner from "@/ui-components/care/MaintenanceBanner";
import CommandPalette from "./CommandPalette";
import MobileTabBar from "./MobileTabBar";
import { PortalContext } from "./PortalContext";
import styles from "./portalShell.module.css";

const collapseKey = (portal, userId) => `cz:sidebar-collapsed:${portal}:${userId}`;

/**
 * Signed-in layout for a portal: sidebar + top bar + page (+ mobile tab bar).
 *  - Loads the current user once; if the session is gone, sends the user to login.
 *  - Sidebar collapse state persists per user (Build Specification M1/M2).
 *  - ⌘K / Ctrl+K opens the command palette (when the portal enables it).
 *  - Shows the maintenance banner when System settings › maintenance mode is on.
 *
 *   <PortalShell portal={PORTALS.admin} sidebar={<Sidebar />} navbar={<Navbar />} palette>{children}</PortalShell>
 */
export default function PortalShell({ portal, sidebar, navbar, palette = false, topBanner, pageFooter, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [notifyTick, setNotifyTick] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsedState] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [maintenance, setMaintenance] = useState(null);
  const realtime = useRealtime(portal.key, Boolean(user));

  const goToLogin = useCallback(
    () => router.replace(`${portal.loginPath}?next=${encodeURIComponent(pathname)}`),
    [router, portal.loginPath, pathname],
  );

  useEffect(() => {
    let active = true;
    getMe(portal.key)
      .then((res) => {
        if (!active) return;
        const me = res.data.user;
        setUser(me);
        setCollapsedState(localStorage.getItem(collapseKey(portal.key, me.id)) === "1");
      })
      .catch((error) => active && isAuthError(error) && goToLogin());
    return () => {
      active = false;
    };
  }, [portal.key, goToLogin]);

  useEffect(() => {
    getPublicSettings()
      .then((s) => s.general?.maintenanceMode && setMaintenance(true))
      .catch(() => {});
  }, []);

  const setCollapsed = useCallback(
    (value) => {
      setCollapsedState(value);
      if (user) localStorage.setItem(collapseKey(portal.key, user.id), value ? "1" : "0");
    },
    [portal.key, user],
  );

  // ⌘K / Ctrl+K → command palette
  useEffect(() => {
    if (!palette) return undefined;
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [palette]);

  const signOut = useCallback(async () => {
    setSigningOut(true);
    try {
      await logout(portal.key);
    } finally {
      router.replace(portal.loginPath);
    }
  }, [portal.key, portal.loginPath, router]);

  const value = useMemo(
    () => ({
      portal,
      user,
      signOut,
      signingOut,
      menuOpen,
      setMenuOpen,
      collapsed,
      setCollapsed,
      realtime,
      openPalette: palette ? () => setPaletteOpen(true) : null,
      /** Admin permission check; other portals have no permission model. */
      // (permissive until the user has loaded, so the sidebar doesn't flash empty — pages use <PermissionGate>)
      can: (permission) => !permission || portal.key !== "admin" || !user || Boolean(user.permissions?.includes(permission)),
      counts, // live badge counts (unread chats, flagged chats, repeat Rx) — polled from /{role}/badges
      notifications, // bell items (M11), refreshed with the badges
      refreshNotifications: () => setNotifyTick((n) => n + 1),
    }),
    [portal, user, signOut, signingOut, menuOpen, collapsed, setCollapsed, realtime, palette, counts, notifications],
  );

  // Sidebar / tab-bar badges and the tab title, refreshed every 20 s (M10)
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    const load = () =>
      apiRequest(`/${portal.key}/badges`, { role: portal.key })
        .then((r) => {
          if (!live) return;
          setCounts(r.data);
          const n = r.data.unreadMessages ?? r.data.unreadChats ?? 0;
          document.title = `${n ? `(${n}) ` : ""}${document.title.replace(/^\(\d+\) /, "")}`;
        })
        .catch(() => {});
    const loadBell = () =>
      apiRequest(`/${portal.key}/notifications`, { role: portal.key })
        .then((r) => live && setNotifications(r.data.items))
        .catch(() => {});
    load();
    loadBell();
    const t = setInterval(() => (load(), loadBell()), 20000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [user, portal.key, notifyTick]);

  return (
    <PortalContext.Provider value={value}>
      <div
        className={`${styles.shell} ${collapsed ? styles.shellCollapsed : ""}`}
        data-portal={portal.key}
      >
        <a href="#portal-main" className={styles.skipLink}>
          Skip to content
        </a>
        {sidebar}
        {menuOpen && (
          <button
            type="button"
            className={styles.backdrop}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <div className={styles.main}>
          {maintenance && <MaintenanceBanner />}
          {topBanner}
          {navbar}
          <main id="portal-main" className={styles.content} tabIndex={-1}>
            {children}
            {pageFooter}
          </main>
        </div>
        <MobileTabBar />
        {palette && <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />}
      </div>
    </PortalContext.Provider>
  );
}
