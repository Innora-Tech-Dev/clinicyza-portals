import PatientCall from "@/components/shared/call/PatientCall";

export const metadata = { title: "Video consultation" };

// /patient/call/{appointmentId} — full-screen call (M7)
export default async function PatientCallPage({ params }) {
  const { id } = await params;
  return <PatientCall id={id} />;
}
