import { notFound } from "next/navigation";
import { findNavPage } from "@/constants/navigation";
import { PORTALS } from "@/constants/portals";
import ComingSoonMain from "@/components/shared/coming-soon/ComingSoonMain";

/** Resolves a not-yet-built portal page from the navigation config; unknown URLs → 404. */
export default function ComingSoon({ portalKey, pathname }) {
  const page = findNavPage(portalKey, pathname);
  if (!page || page.detail) notFound(); // detail URLs only exist once their page is built
  return <ComingSoonMain page={page} dashboardPath={PORTALS[portalKey].dashboardPath} />;
}

export function comingSoonTitle(portalKey, pathname) {
  return findNavPage(portalKey, pathname)?.label ?? "Not found";
}
