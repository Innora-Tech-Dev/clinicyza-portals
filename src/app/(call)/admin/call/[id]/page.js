import ObserverCall from "@/components/shared/call/ObserverCall";

export const metadata = { title: "Video consultation" };

// /admin/call/{appointmentId} — full-screen call (M7)
export default async function ObserverCallPage({ params }) {
  const { id } = await params;
  return <ObserverCall id={id} />;
}
