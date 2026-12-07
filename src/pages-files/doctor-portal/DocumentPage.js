import { Suspense } from "react";
import Main from "@/components/doctor-portal/documents/DocumentPageMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Document builder / viewer — rendered by app/(doctor-portal)/doctor/documents/[id]/page.js */
export default function DocumentPage({ id }) {
  return (
    <Suspense fallback={<SkeletonLines lines={10} />}>
      <Main id={id} />
    </Suspense>
  );
}
