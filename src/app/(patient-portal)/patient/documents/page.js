import Documents from "@/pages-files/patient-portal/Documents";

export const metadata = { title: "My documents" };

// /patient/documents — Patient p.29 (first version in M8; the health hub completes it in M9)
export default function PatientDocumentsPage() {
  return <Documents />;
}
