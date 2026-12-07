import Main from "@/components/admin-portal/quick/QuickAdminMain";

export const metadata = { title: "Quick bookings" };

// /admin/quick-bookings — Admin p.18
export default function Page() {
  return <Main view="queue" />;
}
