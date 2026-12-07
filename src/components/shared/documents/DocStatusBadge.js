import { DOC_STATUS } from "@/lib/documents";
import StatusBadge from "@/ui-components/data-display/StatusBadge";

/** Draft / Sent / Viewed by patient / Void (Doctor p.23-28). */
export default function DocStatusBadge({ status, size = "sm" }) {
  const s = DOC_STATUS[status] ?? DOC_STATUS.draft;
  return (
    <StatusBadge tone={s.tone} icon={s.icon} size={size}>
      {s.label}
    </StatusBadge>
  );
}
