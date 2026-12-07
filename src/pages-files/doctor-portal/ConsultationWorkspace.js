import { Suspense } from "react";
import Main from "@/components/doctor-portal/workspace/WorkspaceMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Consultation workspace — rendered by app/(doctor-portal)/doctor/consultations/[id]/page.js */
export default function ConsultationWorkspace({ id }) {
  return (
    <Suspense fallback={<SkeletonLines lines={10} />}>
      <Main id={id} />
    </Suspense>
  );
}
