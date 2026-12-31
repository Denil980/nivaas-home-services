import type { Metadata } from "next";
import { CouponsManager } from "@/components/admin/coupons-manager";
import { getAdminCoupons } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Marketing",
};

export default async function AdminMarketingPage() {
  const coupons = await getAdminCoupons();

  return (
    <CouponsManager
      coupons={coupons.map((c) => ({
        ...c,
        validFrom: c.validFrom.toISOString(),
        validTo: c.validTo.toISOString(),
      }))}
    />
  );
}
