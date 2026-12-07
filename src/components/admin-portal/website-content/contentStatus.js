import StatusBadge from "@/ui-components/data-display/StatusBadge";

/** Status chips for website content (blog posts, legal versions, ticker / banner items). */
const PRESETS = {
  draft: { tone: "neutral", icon: "pencil", label: "Draft" },
  scheduled: { tone: "violet", icon: "clock", label: "Scheduled" },
  published: { tone: "success", icon: "check", label: "Published" },
  live: { tone: "success", icon: "check", label: "Live" },
  archived: { tone: "neutral", icon: "archive", label: "Archived" },
  hidden: { tone: "neutral", icon: "eyeOff", label: "Hidden" },
  ended: { tone: "neutral", icon: "clock", label: "Ended" },
  open: { tone: "warning", icon: "inbox", label: "Open" },
  replied: { tone: "info", icon: "send", label: "Replied" },
  closed: { tone: "neutral", icon: "check", label: "Closed" },
  pending: { tone: "warning", icon: "clock", label: "Pending opt-in" },
  subscribed: { tone: "success", icon: "check", label: "Subscribed" },
  unsubscribed: { tone: "neutral", icon: "x", label: "Unsubscribed" },
};

export default function ContentStatus({ status, size = "sm", children }) {
  const p = PRESETS[status] ?? { tone: "lavender", label: status };
  return (
    <StatusBadge tone={p.tone} icon={p.icon} size={size}>
      {children ?? p.label}
    </StatusBadge>
  );
}
