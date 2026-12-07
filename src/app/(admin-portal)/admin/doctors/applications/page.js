import DoctorApplications from "@/pages-files/admin-portal/DoctorApplications";

export const metadata = { title: "Doctor applications" };

// /admin/doctors/applications — review queue (Admin p.23)
export default function DoctorApplicationsPage() {
  return <DoctorApplications />;
}
