import Main from "@/components/admin-portal/quick/QuickAdminMain";

export const metadata = { title: "Quick service questions" };

// /admin/quick-services/questions — Admin p.70 (question builder in each service's drawer)
export default function Page() {
  return <Main view="manage" />;
}
