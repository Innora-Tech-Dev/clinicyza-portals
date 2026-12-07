import ComingSoon, { comingSoonTitle } from "@/pages-files/shared/ComingSoon";

const pathOf = async (params) => `/admin/${(await params).section.join("/")}`;

export async function generateMetadata({ params }) {
  return { title: comingSoonTitle("admin", await pathOf(params)) };
}

// /admin/<any page from constants/navigation.js> — placeholder until its milestone ships
export default async function AdminSectionPage({ params }) {
  return <ComingSoon portalKey="admin" pathname={await pathOf(params)} />;
}
