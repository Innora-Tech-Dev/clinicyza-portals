import Main from "@/components/doctor-portal/care/CareDetail";

export const metadata = { title: "Care programme" };

export default async function Page({ params }) {
  const { id } = await params;
  return <Main id={id} role="doctor" />;
}
