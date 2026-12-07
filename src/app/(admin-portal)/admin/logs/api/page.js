import Main from "@/components/admin-portal/ops/LogsMain";

export const metadata = { title: "API log" };

// /admin/logs/api — Admin p.74
export default function Page() {
  return <Main kind="api" />;
}
