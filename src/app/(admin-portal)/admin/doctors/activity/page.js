import Main from "@/components/admin-portal/ops/ActivityMain";

export const metadata = { title: "Doctor activity logs" };

// /admin/doctors/activity — Admin p.51
export default function Page() {
  return <Main who="doctors" />;
}
