import PatientProfile from "@/pages-files/doctor-portal/PatientProfile";

export const metadata = { title: "Patient" };

// /doctor/patients/{id} — 403 unless the doctor has seen this patient
export default async function DoctorPatientPage({ params }) {
  const { id } = await params;
  return <PatientProfile id={id} />;
}
