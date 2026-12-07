"use client";

import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import PermissionDenied from "./PermissionDenied";

/**
 * Show children only when the signed-in admin's role has `permission` (spec M2).
 * The API enforces the same rule (403 PERMISSION_DENIED) — this is the matching screen.
 */
export default function PermissionGate({ permission, children }) {
  const { portal, user } = usePortal();
  if (!permission || portal.key !== "admin") return children;
  if (!user) return <SkeletonLines lines={4} />;
  if (!user.permissions?.includes(permission)) return <PermissionDenied roleName={user.adminRoleName} />;
  return children;
}
