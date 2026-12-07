import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Radiology orders" };

// /doctor/radiology-orders — Doctor p.28
export default function DoctorRadiologyOrdersPage() {
  return <DocumentList type="radiology_order" />;
}
