import { Suspense } from "react";
import Main from "@/components/doctor-portal/patients/RecordsMain";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";

/** Medical records — rendered by app/(doctor-portal)/doctor/medical-records/page.js */
export default function MedicalRecords() {
  return (
    <Suspense fallback={<SkeletonLines lines={6} />}>
      <Main />
    </Suspense>
  );
}
