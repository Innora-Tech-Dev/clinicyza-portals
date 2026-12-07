import DoctorProfile from "@/pages-files/admin-portal/DoctorProfile";

export const metadata = { title: "Doctor profile" };

// /admin/doctors/all/{id} — doctor profile (Admin p.50)
export default async function DoctorProfilePage({ params }) {
  return <DoctorProfile id={(await params).id} />;
}
