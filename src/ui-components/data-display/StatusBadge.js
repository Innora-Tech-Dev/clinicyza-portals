import Icon from "@/ui-components/icons/Icon";
import styles from "./dataDisplay.module.css";

/** Preset statuses from Admin p.1 — colour is never used alone: always icon + word. */
export const STATUS_PRESETS = {
  completed: { tone: "success", icon: "check", label: "Completed" },
  upcoming: { tone: "info", icon: "clock", label: "Upcoming" },
  in_session: { tone: "violet", icon: "video", label: "In session" },
  pending: { tone: "warning", icon: "alert", label: "Pending" },
  cancelled: { tone: "danger", icon: "x", label: "Cancelled" },
  no_show: { tone: "neutral", icon: "ban", label: "No-show" },
  flagged: { tone: "danger", icon: "flag", label: "Flagged" },
  locked: { tone: "neutral", icon: "lock", label: "Locked" },
  admin_joined: { tone: "outline", icon: "shieldPlain", label: "Admin joined" },
  active: { tone: "success", icon: "check", label: "Active" },
  paid: { tone: "success", icon: "check", label: "Paid" },
  refunded: { tone: "neutral", icon: "undo", label: "Refunded" },
  failed: { tone: "danger", icon: "circleX", label: "Failed" },
  draft: { tone: "neutral", icon: "pencil", label: "Draft" },
  sent: { tone: "info", icon: "send", label: "Sent" },
  verified: { tone: "success", icon: "verified", label: "Verified" },
};

/**
 * Status badge.
 *   <StatusBadge status="in_session" />                     preset
 *   <StatusBadge tone="warning" icon="alert">Waiting</StatusBadge>   custom
 * tone: success | warning | danger | info | violet | neutral | lavender | outline
 */
export default function StatusBadge({ status, tone, icon, children, size = "md", className = "" }) {
  const preset = STATUS_PRESETS[status] ?? {};
  const t = tone ?? preset.tone ?? "lavender";
  const i = icon === null ? null : icon ?? preset.icon;
  return (
    <span className={`${styles.badge} ${styles[`tone_${t}`]} ${styles[`badge_${size}`]} ${className}`}>
      {i && <Icon name={i} size={size === "sm" ? 12 : 14} strokeWidth={2.2} />}
      {children ?? preset.label}
    </span>
  );
}
