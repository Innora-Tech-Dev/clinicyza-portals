import CallShell from "@/components/shared/call/CallShell";

/** Full-screen call pages for all three portals (no sidebar): /patient/call/{id}, /doctor/call/{id}, /admin/call/{id}. */
export default function CallLayout({ children }) {
  return <CallShell>{children}</CallShell>;
}
