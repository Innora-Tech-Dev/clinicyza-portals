import DocumentPage from "@/pages-files/doctor-portal/DocumentPage";

export const metadata = { title: "Document" };

// /doctor/documents/{id} or /doctor/documents/new?type=&patient=&appointment= — Doctor p.11-13
export default async function DoctorDocumentPage({ params }) {
  const { id } = await params;
  return <DocumentPage id={id} />;
}
