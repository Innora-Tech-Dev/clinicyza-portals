import Main from "@/components/admin-portal/ops/LogsMain";

export const metadata = { title: "Payments log" };

// /admin/logs/payments — Admin p.76
export default function Page() {
  return <Main kind="payments" />;
}
