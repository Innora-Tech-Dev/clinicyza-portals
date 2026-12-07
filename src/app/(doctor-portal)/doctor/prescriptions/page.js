import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Prescriptions" };

// /doctor/prescriptions — Doctor p.23
export default function DoctorPrescriptionsPage() {
  return <DocumentList type="prescription" />;
}
