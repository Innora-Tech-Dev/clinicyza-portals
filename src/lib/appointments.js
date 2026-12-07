/**
 * Appointment display helpers shared by the patient, doctor and admin screens (M6).
 * Times are shown in the viewer's time zone unless one is passed.
 */

/** Server status → StatusBadge preset / label. */
export const STATUS_BADGE = {
  PENDING_PAYMENT: { status: "pending", label: "Held" },
  CONFIRMED: { status: "upcoming", label: "Upcoming" },
  IN_SESSION: { status: "in_session", label: "In session" },
  COMPLETED: { status: "completed", label: "Completed" },
  CANCELLED_BY_PATIENT: { status: "cancelled", label: "Cancelled · patient" },
  CANCELLED_BY_DOCTOR: { status: "cancelled", label: "Cancelled · doctor" },
  CANCELLED_BY_ADMIN: { status: "cancelled", label: "Cancelled · Clinicyza" },
  NO_SHOW_PATIENT: { status: "no_show", label: "Patient no-show" },
  NO_SHOW_DOCTOR: { status: "no_show", label: "Doctor no-show" },
  EXPIRED: { status: "no_show", label: "Hold expired" },
};

export const OUTCOME_LABEL = { resolved: "Resolved", follow_up: "Follow-up needed", referred: "Referred" };
export const DURATION_LABEL = { today: "Since today", few_days: "A few days", about_a_week: "About a week", few_weeks: "A few weeks", months: "Months or longer", not_sure: "Not sure" };

export const isCancelled = (s) => s?.startsWith("CANCELLED");
export const euro = (cents) => `€${((cents ?? 0) / 100).toFixed(2)}`;
export const viewerZone = () => (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Europe/Rome");
const zoneLabel = (tz) => tz.split("/").pop().replace("_", " ");

/** "Wed 11 Nov · 10:30" */
export function when(iso, timeZone = viewerZone()) {
  if (!iso) return "—";
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone });
  return `${day} · ${time}`;
}
export const dayOnly = (iso, timeZone = viewerZone()) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone });
export const timeOnly = (iso, timeZone = viewerZone()) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone });
export const whenWithZone = (iso, timeZone = viewerZone()) => `${when(iso, timeZone)} (${zoneLabel(timeZone)})`;

/** Payment line for lists: "€35.00 · not charged", "No charge", "Paid €35.00"… */
export function paymentLabel(a) {
  if (!a.payment) return "—";
  if (a.payment.method === "no_charge" || a.noCharge) return "No charge";
  if (a.payment.status === "not_charged") return `${euro(a.price.total)} · not charged`;
  if (a.payment.status === "refunded") return "Refunded";
  return euro(a.price.total);
}

const EVENT_TITLE = {
  held: "Time held",
  booked: "Booked",
  coupon_applied: "Coupon applied",
  confirmed: "Booked",
  rescheduled: "Rescheduled",
  reminder_sent: "Reminder sent",
  in_session: "Consultation started",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
  refund: "Refund",
  expired: "Hold expired",
  review: "Review left",
};

/**
 * Timeline items for <Timeline> (Patient p.16-17, Admin p.12): real events, then the steps still ahead
 * (Consultation, Documents) as pending.
 */
export function timelineItems(appt, { viewer = "patient", timeZone } = {}) {
  const hide = viewer === "patient" ? ["held", "coupon_applied"] : ["held"];
  const items = (appt.timeline ?? [])
    .filter((e) => !hide.includes(e.type))
    .map((e) => ({
      title: EVENT_TITLE[e.type] ?? e.type,
      detail: e.message,
      time: when(e.at, timeZone),
      state: e.type === "cancelled" || e.type === "no_show" ? "warning" : e.type === "completed" ? "success" : "done",
    }));
  if (["CONFIRMED", "IN_SESSION"].includes(appt.status)) {
    items.push({ title: "Consultation", detail: appt.status === "IN_SESSION" ? "In progress" : `Join opens ${appt.policy?.joinMinutesBefore ?? 10} min before`, time: when(appt.startsAt, timeZone), state: appt.status === "IN_SESSION" ? "current" : "pending" });
    items.push({ title: "Documents issued", detail: "Prescriptions and notes appear after the consultation", state: "pending" });
  }
  return items;
}
