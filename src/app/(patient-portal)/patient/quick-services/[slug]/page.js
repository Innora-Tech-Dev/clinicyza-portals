import Main from "@/components/patient-portal/quick/QuickFlowMain";

export const metadata = { title: "Quick service" };

// /patient/quick-services/{slug} — questionnaire
export default async function Page({ params }) {
  const { slug } = await params;
  return <Main slug={slug} />;
}
