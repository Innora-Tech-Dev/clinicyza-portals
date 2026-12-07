import Main from "@/components/admin-portal/ops/PatientProfileMain";

export const metadata = { title: "Patient" };

// /admin/patients/all/{id} — Admin p.21
export default async function Page({ params }) {
  const { id } = await params;
  return <Main id={id} />;
}
