import Main from "@/components/admin-portal/ops/DoctorStatsMain";

export const metadata = { title: "Consultation stats" };

// /admin/doctors/consultation-stats — Admin p.52
export default function Page() {
  return <Main kind="consultations" />;
}
