import Main from "@/components/admin-portal/ops/LogsMain";

export const metadata = { title: "Audit log" };

// /admin/logs/audit — global audit log
export default function Page() {
  return <Main kind="audit" />;
}
