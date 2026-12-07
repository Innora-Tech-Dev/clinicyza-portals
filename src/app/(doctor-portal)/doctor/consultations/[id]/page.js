import ConsultationWorkspace from "@/pages-files/doctor-portal/ConsultationWorkspace";

export const metadata = { title: "Consultation" };

// /doctor/consultations/{appointmentId} — Doctor p.10-13
export default async function DoctorConsultationPage({ params }) {
  const { id } = await params;
  return <ConsultationWorkspace id={id} />;
}
