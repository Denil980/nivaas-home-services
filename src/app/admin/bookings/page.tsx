import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBookingTable } from "@/components/admin/admin-booking-table";
import { getAdminBookingList } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bookings",
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminBookingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const payment =
    typeof params.payment === "string" ? params.payment : "";

  const all = await getAdminBookingList(500);

  const filtered = all.filter((row) => {
    if (status && row.status !== status) return false;
    if (payment && row.paymentStatus !== payment) return false;
    if (query) {
      const haystack = [
        row.reference,
        row.customerName,
        row.serviceName,
        row.city,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const rows = filtered.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <Suspense fallback={<div className="h-96" />}>
      <AdminBookingTable rows={rows} total={rows.length} />
    </Suspense>
  );
}
