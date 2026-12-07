"use client";

import { createContext, useContext } from "react";

export const PortalContext = createContext(null);

/**
 * Portal shell state — use inside a portal layout:
 * { portal, user, signOut, signingOut, menuOpen, setMenuOpen, collapsed, setCollapsed,
 *   realtime, openPalette, counts, notifications }
 */
export function usePortal() {
  const value = useContext(PortalContext);
  if (!value) throw new Error("usePortal() must be used inside <PortalShell>");
  return value;
}
