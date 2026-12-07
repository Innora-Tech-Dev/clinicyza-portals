import Main from "@/components/doctor-portal/care/CareList";

export const metadata = { title: "Chronic disease" };

export default function Page() {
  return <Main programme="chronic" role="admin" />;
}
