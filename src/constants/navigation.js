/**
 * Sidebar navigation for each portal (Admin p.2, Doctor p.2, Patient p.5 of the design files).
 * Family, packages and subscriptions are intentionally left out (Build Specification §0).
 *
 * Item: { label, href, icon, milestone?, badgeKey?, permission?, children? }
 *  - permission: admin permission needed to see / open it (children inherit their parent's).
 *  - milestone: the build milestone that delivers the page (see clinicyza-server/docs/MILESTONES.md).
 *    Items without a page yet render the "Coming in milestone X" placeholder.
 *  - badgeKey: key of a live count (e.g. unread chats) shown as a badge.
 */

const BUILT = 14; // highest milestone whose pages exist

const item = (label, href, icon, milestone = BUILT, extra = {}) => ({ label, href, icon, milestone, ...extra });

export const NAVIGATION = {
  admin: [
    { title: "Overview", items: [item("Dashboard", "/admin/dashboard", "home", BUILT, { permission: "dashboard" })] },
    {
      title: "Communication",
      items: [
        item("Chat Monitor", "/admin/chat-monitor", "message", 10, { permission: "chat:read", badgeKey: "flaggedChats" }),
        item("Notifications", "/admin/notifications", "bell", 11, { permission: "notifications" }),
      ],
    },
    {
      title: "Care operations",
      items: [
        item("Appointments", "/admin/appointments", "calendar", 6, { permission: "appointments" }),
        item("Quick bookings", "/admin/quick-bookings", "zap", 13, { permission: "quick_bookings", badgeKey: "quickBookings" }),
        item("Physical clinic", "/admin/physical-clinic", "hospital", 14, { permission: "physical_clinic",
          children: [
            item("Appointments", "/admin/physical-clinic/appointments", null, 14),
            item("Patients", "/admin/physical-clinic/patients", null, 14),
            item("New patient", "/admin/physical-clinic/new-patient", null, 14),
          ],
        }),
      ],
    },
    {
      title: "People",
      items: [
        item("Patients", "/admin/patients", "users", 12, { permission: "patients",
          children: [
            item("All patients", "/admin/patients/all", null, 12),
            item("Activity timeline", "/admin/patients/activity", null, 12),
          ],
        }),
        item("Doctors", "/admin/doctors", "stetho", 5, { permission: "doctors",
          children: [
            item("All doctors", "/admin/doctors/all", null, 5),
            item("Applications", "/admin/doctors/applications", null, 3),
            item("Activity logs", "/admin/doctors/activity", null, 12),
            item("Consultation stats", "/admin/doctors/consultation-stats", null, 12),
            item("Prescription stats", "/admin/doctors/prescription-stats", null, 12),
          ],
        }),
        item("Sessions", "/admin/sessions", "monitor", 3, { permission: "sessions" }),
        item("Admin users & roles", "/admin/admin-users", "shieldPlain", 3, { permission: "admin_users" }),
      ],
    },
    {
      title: "Clinical",
      items: [
        item("Prescriptions", "/admin/prescriptions", "pill", 8, { permission: "prescriptions" }),
        item("Repeat prescriptions", "/admin/repeat-prescriptions", "repeat", 9, { permission: "repeat_prescriptions",
          children: [
            item("Manage requests", "/admin/repeat-prescriptions/requests", null, 9),
            item("Dashboard", "/admin/repeat-prescriptions/dashboard", null, 9),
            item("Analytics", "/admin/repeat-prescriptions/analytics", null, 14),
            item("Controlled-drug audit", "/admin/repeat-prescriptions/controlled-drugs", null, 14),
            item("Catalogue health", "/admin/repeat-prescriptions/catalogue-health", null, 14),
          ],
        }),
        item("Care programmes", "/admin/care-programmes", "heart", 14, { permission: "care_programmes",
          children: [
            item("Antenatal", "/admin/care-programmes/antenatal", null, 14),
            item("Immunization", "/admin/care-programmes/immunization", null, 14),
            item("Chronic disease", "/admin/care-programmes/chronic-disease", null, 14),
            item("Palliative care", "/admin/care-programmes/palliative", null, 14),
          ],
        }),
      ],
    },
    {
      title: "Clinical audit",
      items: [
        item("Audit", "/admin/audit", "clipboard", 14, { permission: "clinical_audit",
          children: [
            item("Audit dashboard", "/admin/audit/dashboard", null, 14),
            item("Disease registers", "/admin/audit/disease-registers", null, 14),
            item("Vaccinations", "/admin/audit/vaccinations", null, 14),
            item("Clinical indicators", "/admin/audit/indicators", null, 14),
            item("Saved audits", "/admin/audit/saved", null, 14),
          ],
        }),
      ],
    },
    {
      title: "Revenue",
      items: [
        item("Payments", "/admin/payments", "card", 6, { permission: "payments_refunds" }),
        item("Refunds", "/admin/refunds", "undo", 6, { permission: "payments_refunds" }),
        item("Coupons", "/admin/coupons", "tag", 6, { permission: "coupons" }),
        item("Doctor earnings & payouts", "/admin/earnings", "wallet", 12, { permission: "earnings" }),
      ],
    },
    {
      title: "Catalogue",
      items: [
        item("Services", "/admin/services", "grid", 5, { permission: "catalogue" }),
        item("Quick services", "/admin/quick-services", "zap", 13, { permission: "catalogue",
          children: [
            item("Manage", "/admin/quick-services/manage", null, 13),
            item("Questions", "/admin/quick-services/questions", null, 13),
            item("Usage stats", "/admin/quick-services/usage", null, 13),
            item("Category performance", "/admin/quick-services/categories", null, 13),
          ],
        }),
        item("Pharmacies", "/admin/pharmacies", "store", 5, { permission: "catalogue" }),
        item("Medications", "/admin/medications", "pill", 5, { permission: "catalogue" }),
        item("Countries", "/admin/countries", "earth", 5, { permission: "catalogue" }),
        item("Commission", "/admin/commission", "wallet", 5, { permission: "earnings" }),
      ],
    },
    {
      title: "Website content",
      items: [
        item("Blogs", "/admin/blogs", "doc", 4, { permission: "website_content" }),
        item("Legal documents", "/admin/legal", "scale", 4, { permission: "website_content" }),
        item("Ticker & banners", "/admin/ticker", "megaphone", 4, { permission: "website_content" }),
        item("Contact enquiries", "/admin/enquiries", "inbox", 4, { permission: "website_content" }),
        item("Newsletter", "/admin/newsletter", "mails", 4, { permission: "website_content" }),
        item("City pages", "/admin/locations", "pin", 4, { permission: "website_content" }),
      ],
    },
    {
      title: "System",
      items: [
        item("Logs", "/admin/logs", "terminal", 12, { permission: "logs",
          children: [
            item("Email", "/admin/logs/email", null, 11),
            item("Failed emails", "/admin/logs/failed-emails", null, 11),
            item("API", "/admin/logs/api", null, 12),
            item("Error", "/admin/logs/errors", null, 12),
            item("Payments (Revolut)", "/admin/logs/payments", null, 12),
            item("Audit", "/admin/logs/audit", null, 12),
          ],
        }),
        item("Email templates", "/admin/email-templates", "mailX", 11, { permission: "system_settings" }),
        item("System settings", "/admin/settings", "settings", 12, { permission: "system_settings" }),
        item("Timezone check", "/admin/timezone-check", "clock", 12, { permission: "system_settings" }),
      ],
    },
  ],

  doctor: [
    { title: "Overview", items: [item("Dashboard", "/doctor/dashboard", "grid")] },
    {
      title: "Consultations",
      items: [
        item("Appointments", "/doctor/appointments", "calendar", 6, { badgeKey: "appointmentsToday" }),
        item("Consultation queue", "/doctor/queue", "list", 6),
        item("Past consultations", "/doctor/past-consultations", "history", 6),
        item("Quick services", "/doctor/quick-services", "zap", 13, { badgeKey: "quickServices" }),
        item("Physical clinic", "/doctor/physical-clinic", "hospital", 14),
      ],
    },
    {
      title: "Messages",
      items: [item("Patient chats", "/doctor/chats", "message", 10, { badgeKey: "unreadChats" })],
    },
    {
      title: "Patients",
      items: [
        item("My patients", "/doctor/patients", "users", 8),
        item("Medical records", "/doctor/medical-records", "folder", 8),
      ],
    },
    {
      title: "Orders & forms",
      items: [
        item("Prescriptions", "/doctor/prescriptions", "pill", 8),
        item("Repeat prescriptions", "/doctor/repeat-prescriptions", "repeat", 9, { badgeKey: "repeatRx" }),
        item("Medical certificates", "/doctor/certificates", "doc", 8),
        item("Medical leave", "/doctor/medical-leave", "bed", 8),
        item("Referral letters", "/doctor/referrals", "arrow", 8),
        item("Lab orders", "/doctor/lab-orders", "flask", 8),
        item("Radiology orders", "/doctor/radiology-orders", "scan", 8),
      ],
    },
    {
      title: "Care programmes",
      items: [
        item("Antenatal care", "/doctor/antenatal", "heart", 14),
        item("Immunization", "/doctor/immunization", "syringe", 14),
      ],
    },
    {
      title: "Practice",
      items: [
        item("Schedule & availability", "/doctor/schedule", "calcheck", 5),
        item("Earnings", "/doctor/earnings", "euro", 12),
      ],
    },
    {
      title: "Account",
      items: [
        item("My profile", "/doctor/profile", "userCircle", 5),
        item("Settings", "/doctor/settings", "settings", 5),
      ],
    },
  ],

  patient: [
    {
      title: "Care hub",
      items: [
        item("Home", "/patient/dashboard", "home"),
        item("Appointments", "/patient/appointments", "calendar", 6),
        item("Messages", "/patient/messages", "message", 10, { badgeKey: "unreadMessages" }),
        item("Quick services", "/patient/quick-services", "zap", 13),
      ],
    },
    {
      title: "Health records",
      items: [
        item("Prescriptions", "/patient/prescriptions", "pill", 9),
        item("Repeat prescriptions", "/patient/repeat-prescriptions", "repeat", 9),
        item("Medical records", "/patient/records", "folder", 9),
        item("My documents", "/patient/documents", "doc", 8),
      ],
    },
    {
      title: "Account",
      items: [
        item("My profile", "/patient/profile", "userCircle", 9),
        item("Settings", "/patient/settings", "settings", 9),
        item("Help & support", "/patient/help", "help", 9),
      ],
    },
  ],
};

/** Pages that aren't items in the sidebar but still need a title (e.g. the booking flow). */
const EXTRA_PAGES = {
  patient: [item("Book a consultation", "/patient/book", "plus", 6)],
  admin: [],
  doctor: [item("Consultation", "/doctor/consultations", "clipboard", 8), item("Document", "/doctor/documents", "doc", 8)],
};

/** Bottom tab bar on phones (Admin wireframe p.4, Patient p.13). */
export const MOBILE_TABS = {
  admin: [
    { label: "Home", href: "/admin/dashboard", icon: "home" },
    { label: "Chats", href: "/admin/chat-monitor", icon: "message", badgeKey: "flaggedChats" },
    { label: "Appointments", href: "/admin/appointments", icon: "calendar" },
    { label: "More", action: "menu", icon: "apps" },
  ],
  patient: [
    { label: "Home", href: "/patient/dashboard", icon: "home" },
    { label: "Appointments", href: "/patient/appointments", icon: "calendar" },
    { label: "Book", href: "/patient/book", icon: "plus", primary: true },
    { label: "Messages", href: "/patient/messages", icon: "message", badgeKey: "unreadMessages" },
    { label: "Records", href: "/patient/records", icon: "folder" },
  ],
};

/** Every leaf page of a portal, flattened: [{ ...item, group, parent }]. */
export function flattenNavigation(portalKey) {
  const out = [];
  for (const group of NAVIGATION[portalKey] ?? []) {
    for (const entry of group.items) {
      if (entry.children) {
        for (const child of entry.children) out.push({ ...child, icon: entry.icon, permission: child.permission ?? entry.permission, group: group.title, parent: entry.label });
      } else {
        out.push({ ...entry, group: group.title, parent: null });
      }
    }
  }
  for (const extra of EXTRA_PAGES[portalKey] ?? []) out.push({ ...extra, group: null, parent: null });
  return out;
}

/** Find the page for a pathname (exact match, or the parent group's own href → its first child). */
export function findNavPage(portalKey, pathname) {
  const pages = flattenNavigation(portalKey);
  const exact = pages.find((p) => p.href === pathname);
  if (exact) return exact;
  for (const group of NAVIGATION[portalKey] ?? []) {
    const parent = group.items.find((i) => i.children && i.href === pathname);
    if (parent) return { ...parent.children[0], icon: parent.icon, permission: parent.permission, group: group.title, parent: parent.label };
  }
  // Detail pages (e.g. /admin/blogs/123) belong to the closest listed parent page
  const owner = pages.filter((p) => pathname.startsWith(`${p.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
  return owner ? { ...owner, detail: true } : null;
}

/** Breadcrumb trail for a page: ["People", "Doctors", "Applications"]. */
export function breadcrumbFor(page) {
  if (!page) return [];
  return [page.group, page.parent, page.label].filter(Boolean);
}

export const isBuilt = (page) => page && page.milestone <= BUILT;

/** Milestone names (clinicyza-server/docs/MILESTONES.md) — shown on placeholder pages. */
export const MILESTONE_NAMES = {
  3: "Authentication completion, roles & RBAC",
  4: "Website completion & content management",
  5: "Catalogue, doctor profiles & availability",
  6: "Booking, payments, coupons & refunds",
  7: "Video consultations",
  8: "Doctor clinical workspace & documents",
  9: "Patient health hub",
  10: "Chat system",
  11: "Notifications & email",
  12: "Admin operations, people & revenue",
  13: "Quick services",
  14: "Care programmes, physical clinic & clinical audit",
};
