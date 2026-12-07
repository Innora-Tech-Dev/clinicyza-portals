import { Suspense } from "react";
import Main from "@/components/patient-portal/messages/MessagesMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Messages — rendered by app/(patient-portal)/patient/messages/page.js */
export default function PatientMessages() {
  return (
    <Suspense fallback={<SkeletonLines lines={6} />}>
      <Main />
    </Suspense>
  );
}
