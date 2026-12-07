import Main from "@/components/doctor-portal/care/CareList";

export const metadata = { title: "Immunization" };

export default function Page() {
  return <Main programme="immunization" role="doctor" />;
}
