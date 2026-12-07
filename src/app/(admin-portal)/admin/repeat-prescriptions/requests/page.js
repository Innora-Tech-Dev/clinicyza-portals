import AdminRepeats from "@/pages-files/admin-portal/AdminRepeats";

export const metadata = { title: "Repeat prescriptions" };

// /admin/repeat-prescriptions/requests — Admin p.27 / p.54
export default function Page() {
  return <AdminRepeats view="board" />;
}
