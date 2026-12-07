import Main from "@/components/admin-portal/ops/EarningsMain";

export const metadata = { title: "Doctor earnings & payouts" };

// /admin/earnings — spec M11 (no design)
export default function Page() {
  return <Main role="admin" />;
}
