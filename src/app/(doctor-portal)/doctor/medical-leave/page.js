import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Medical leave" };

// /doctor/medical-leave — Doctor p.25
export default function DoctorMedicalLeavePage() {
  return <DocumentList type="sick_note" />;
}
