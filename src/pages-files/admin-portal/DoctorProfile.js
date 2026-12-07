import Main from "@/components/admin-portal/doctors/DoctorProfileMain";

/** Doctor profile — rendered by app/(admin-portal)/admin/doctors/all/[id]/page.js */
export default function DoctorProfile({ id }) {
  return <Main id={id} />;
}
