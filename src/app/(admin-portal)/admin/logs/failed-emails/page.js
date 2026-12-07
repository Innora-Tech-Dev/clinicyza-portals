import Main from "@/components/admin-portal/notifications/EmailLogMain";

export const metadata = { title: "Failed emails" };

// /admin/logs/failed-emails — Admin p.42
export default function Page() {
  return <Main failedOnly />;
}
