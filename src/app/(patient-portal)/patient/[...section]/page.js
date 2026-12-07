import ComingSoon, { comingSoonTitle } from "@/pages-files/shared/ComingSoon";

const pathOf = async (params) => `/patient/${(await params).section.join("/")}`;

export async function generateMetadata({ params }) {
  return { title: comingSoonTitle("patient", await pathOf(params)) };
}

// /patient/<any page from constants/navigation.js> — placeholder until its milestone ships
export default async function PatientSectionPage({ params }) {
  return <ComingSoon portalKey="patient" pathname={await pathOf(params)} />;
}
