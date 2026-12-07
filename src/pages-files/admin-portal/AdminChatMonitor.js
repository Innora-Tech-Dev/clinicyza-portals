import { Suspense } from "react";
import Main from "@/components/admin-portal/chat-monitor/ChatMonitorMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Chat Monitor — rendered by app/(admin-portal)/admin/chat-monitor/page.js */
export default function AdminChatMonitor() {
  return (
    <Suspense fallback={<SkeletonLines lines={6} />}>
      <Main />
    </Suspense>
  );
}
