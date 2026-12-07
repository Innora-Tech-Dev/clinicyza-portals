import Main from "@/components/doctor-portal/patients/PatientProfileMain";

/** Patient profile — rendered by app/(doctor-portal)/doctor/patients/[id]/page.js */
export default function PatientProfile({ id }) {
  return <Main id={id} />;
}
