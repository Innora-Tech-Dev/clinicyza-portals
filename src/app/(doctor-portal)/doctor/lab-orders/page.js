import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Lab orders" };

// /doctor/lab-orders — Doctor p.27
export default function DoctorLabOrdersPage() {
  return <DocumentList type="lab_order" />;
}
