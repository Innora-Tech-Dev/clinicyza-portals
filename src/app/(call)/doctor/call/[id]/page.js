import DoctorCall from "@/components/shared/call/DoctorCall";

export const metadata = { title: "Video consultation" };

// /doctor/call/{appointmentId} — full-screen call (M7)
export default async function DoctorCallPage({ params }) {
  const { id } = await params;
  return <DoctorCall id={id} />;
}
