import Main from "@/components/doctor-portal/care/CareList";

export const metadata = { title: "Antenatal care" };

export default function Page() {
  return <Main programme="antenatal" role="doctor" />;
}
