import Sessions from "@/pages-files/admin-portal/Sessions";

export const metadata = { title: "Sessions" };

// /admin/sessions — active sessions + force logout (Admin p.24)
export default function SessionsPage() {
  return <Sessions />;
}
