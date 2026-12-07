import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Medical certificates" };

// /doctor/certificates — Doctor p.24
export default function DoctorCertificatesPage() {
  return <DocumentList type="certificate" />;
}
