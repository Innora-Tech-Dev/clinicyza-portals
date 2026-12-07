import Main from "@/components/admin-portal/catalogue/commission/CommissionMain";
import CommissionHistory from "@/components/admin-portal/ops/CommissionHistory";

/** Commission + change history — rendered by app/(admin-portal)/admin/commission/page.js */
export default function Commission() {
  return (
    <>
      <Main />
      <CommissionHistory />
    </>
  );
}
