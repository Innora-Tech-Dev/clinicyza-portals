import Main from "@/components/admin-portal/ops/LogsMain";

export const metadata = { title: "Error log" };

// /admin/logs/errors — Admin p.75
export default function Page() {
  return <Main kind="errors" />;
}
