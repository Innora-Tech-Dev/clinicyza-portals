import Main from "@/components/admin-portal/ops/DoctorStatsMain";

export const metadata = { title: "Prescription stats" };

// /admin/doctors/prescription-stats — Admin p.53
export default function Page() {
  return <Main kind="prescriptions" />;
}
