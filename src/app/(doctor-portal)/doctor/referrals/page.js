import DocumentList from "@/pages-files/doctor-portal/DocumentList";

export const metadata = { title: "Referral letters" };

// /doctor/referrals — Doctor p.26
export default function DoctorReferralsPage() {
  return <DocumentList type="referral" />;
}
