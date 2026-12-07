/** Display helpers — times always shown in the viewer's timezone (spec §1). */

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;

/** "Now", "5 min ago", "3 h ago", "Yesterday", "12 Nov" */
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "—";
  const diff = Math.round((now - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "Now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 172_800) return rtf ? rtf.format(-1, "day").replace(/^./, (c) => c.toUpperCase()) : "Yesterday";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
}

/** "10 Nov · 09:05" */
export function dateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(d);
  return `${day} · ${time}`;
}

/** "1d", "3d", "9d" — age of a queue item (Admin p.23). */
export function shortAge(iso, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return `${Math.max(1, Math.floor((now - new Date(iso).getTime()) / 3_600_000))}h`;
  return `${days}d`;
}

export const fileSize = (bytes) =>
  !bytes ? "" : bytes > 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`;

/** "14 Nov 2026" */
export const formatDate = (iso, timeZone) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(timeZone && { timeZone }) }) : "");
