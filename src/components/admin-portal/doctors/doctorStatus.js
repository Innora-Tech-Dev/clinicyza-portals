import StatusBadge from "@/ui-components/data-display/StatusBadge";

export const STATUS = {
  active: { tone: "success", icon: "check", label: "Active" },
  pending_verification: { tone: "warning", icon: "alert", label: "Pending verification" },
  suspended: { tone: "danger", icon: "ban", label: "Suspended" },
};
export const ONLINE = {
  online: { label: "Online", className: "online" },
  in_session: { label: "In session", className: "inSession" },
  offline: { label: "Offline", className: "offline" },
};

export function DoctorStatusBadge({ status, size = "sm" }) {
  const s = STATUS[status] ?? STATUS.pending_verification;
  return (
    <StatusBadge tone={s.tone} icon={s.icon} size={size}>
      {s.label}
    </StatusBadge>
  );
}
