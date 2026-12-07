import ComingSoon, { comingSoonTitle } from "@/pages-files/shared/ComingSoon";

const pathOf = async (params) => `/doctor/${(await params).section.join("/")}`;

export async function generateMetadata({ params }) {
  return { title: comingSoonTitle("doctor", await pathOf(params)) };
}

// /doctor/<any page from constants/navigation.js> — placeholder until its milestone ships
export default async function DoctorSectionPage({ params }) {
  return <ComingSoon portalKey="doctor" pathname={await pathOf(params)} />;
}
