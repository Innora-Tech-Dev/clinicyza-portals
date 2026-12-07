import Main from "@/components/admin-portal/ops/ActivityMain";

export const metadata = { title: "Patient activity" };

// /admin/patients/activity — Admin p.48
export default function Page() {
  return <Main who="patients" />;
}
