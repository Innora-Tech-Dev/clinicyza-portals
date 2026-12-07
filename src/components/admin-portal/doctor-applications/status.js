/** Application status → badge (Admin p.23: New · In review · Info requested · Rejected). */
export const APPLICATION_STATUS = {
  submitted: { label: "New", tone: "warning", icon: "circleDot" },
  in_review: { label: "In review", tone: "violet", icon: "eye" },
  info_requested: { label: "Info requested", tone: "neutral", icon: "mail" },
  approved: { label: "Approved", tone: "success", icon: "check" },
  rejected: { label: "Rejected", tone: "danger", icon: "x" },
};
