import AdminUsers from "@/pages-files/admin-portal/AdminUsers";

export const metadata = { title: "Admin users & roles" };

// /admin/admin-users — staff + permission matrix (Admin p.25)
export default function AdminUsersPage() {
  return <AdminUsers />;
}
