/**
 * The three portals. `key` is also the API role and the URL segment.
 * Sidebar menus live in constants/navigation.js.
 *
 *   /admin/login → POST {API}/admin/login
 */
const build = ({ key, ...rest }) => ({
  key,
  basePath: `/${key}`,
  loginPath: `/${key}/login`,
  forgotPasswordPath: `/${key}/forgot-password`,
  resetPasswordPath: `/${key}/reset-password`,
  dashboardPath: `/${key}/dashboard`,
  ...rest,
});

export const PORTALS = {
  admin: build({
    key: "admin",
    label: "Admin portal",
    shortLabel: "Admin",
    icon: "shield",
    description: "Manage doctors, patients and platform settings.",
    lockMinutes: 30,
    auth: {
      eyebrow: "Restricted access",
      title: "Sign in to Control Center",
      subtitle: "Use your Clinicyza staff account.",
      notice: "Administrator access only. Every sign-in and action is logged and audited.",
      emailLabel: "Work email",
      submit: "Enter control center",
      rememberDevice: true,
      footer: "Protected by 2-step verification · Need access? Ask a Super admin.",
      brand: { badge: "Admin console", title: "Keep care", accent: "moving forward.", text: "Secure access for authorised Clinicyza staff." },
    },
  }),
  doctor: build({
    key: "doctor",
    label: "Doctor portal",
    shortLabel: "Doctor",
    icon: "stetho",
    description: "See your consultations, patients and notes.",
    lockMinutes: 15,
    auth: {
      eyebrow: "Clinician access",
      title: "Welcome back",
      subtitle: "Sign in to your consultations, patients and documents.",
      emailLabel: "Work email",
      submit: "Continue to dashboard",
      footer: "Protected by 2-step verification.",
      brand: { badge: "Doctor portal", title: "Your practice, in", accent: "focus.", text: "Consultations, prescriptions and patient records — in one secure workspace." },
    },
  }),
  patient: build({
    key: "patient",
    label: "Patient portal",
    shortLabel: "Patient",
    icon: "user",
    description: "Your consultations, prescriptions and documents.",
    auth: {
      eyebrow: "Patient account",
      title: "Welcome back",
      subtitle: "Log in to see your appointments, messages and documents.",
      emailLabel: "Email",
      submit: "Continue to dashboard",
      brand: {
        badge: "Patient portal",
        title: "Care that feels",
        accent: "personal.",
        text: "See a doctor by video, get your prescription sent to your pharmacy, and keep every document in one safe place.",
        features: ["Expert doctors wherever you are", "Prescriptions to your local pharmacy", "Message your doctor after your visit"],
      },
    },
  }),
};

export const PORTAL_LIST = Object.values(PORTALS);
