import Main from "@/components/doctor-portal/documents/DocumentListMain";

/** Orders & forms list pages (Doctor p.23-28) — rendered by app/(doctor-portal)/doctor/<type>/page.js */
export default function DocumentList({ type }) {
  return <Main type={type} />;
}
