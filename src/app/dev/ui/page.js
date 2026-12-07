import { notFound } from "next/navigation";
import UiCatalog from "@/pages-files/dev/UiCatalog";

export const metadata = { title: "UI library", robots: { index: false, follow: false } };

// /dev/ui — every component and state (spec M1 "storybook-style internal page"). 404 in production.
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiCatalog />;
}
