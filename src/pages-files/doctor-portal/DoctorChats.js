import { Suspense } from "react";
import Main from "@/components/doctor-portal/chats/ChatsMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Patient chats — rendered by app/(doctor-portal)/doctor/chats/page.js */
export default function DoctorChats() {
  return (
    <Suspense fallback={<SkeletonLines lines={6} />}>
      <Main />
    </Suspense>
  );
}
