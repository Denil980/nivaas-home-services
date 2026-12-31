import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminCustomers } from "@/server/admin-repo";
import { formatDate, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customers",
};

export default async function AdminCustomersPage() {
  const customers = await getAdminCustomers();

  return (
    <div className="space-y-4">
      <p className="text-[0.875rem] text-ink-500">
        {customers.length} registered customers. Lifetime spend counts every
        booking placed, including cancelled work.
      </p>

      {customers.length ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-left">
              <thead>
                <tr className="border-b border-line bg-canvas-2">
                  <Th>Customer</Th>
                  <Th>Contact</Th>
                  <Th>Referral</Th>
                  <Th align="right">Bookings</Th>
                  <Th align="right">Lifetime spend</Th>
                  <Th align="right">Joined</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition-colors duration-150 hover:bg-canvas-2/60"
                  >
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas-2 text-[0.75rem] font-bold text-ink-700">
                          {customer.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[0.875rem] font-semibold text-ink-900">
                            {customer.name}
                          </p>
                          {customer.marketingOptIn ? (
                            <Badge variant="brand" size="sm">
                              Marketing opt-in
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <p className="text-[0.8125rem] text-ink-700">
                        {customer.phone ?? "—"}
                      </p>
                      <p className="truncate text-[0.75rem] text-ink-400">
                        {customer.email ?? "—"}
                      </p>
                    </Td>
                    <Td>
                      <span className="font-mono text-[0.8125rem] text-ink-600">
                        {customer.referralCode ?? "—"}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] text-ink-700 tabular">
                        {customer.bookings}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                        {formatINR(customer.spendMinor)}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.8125rem] text-ink-500">
                        {formatDate(customer.createdAt)}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            title="No customers registered yet"
            description="Customers are created automatically when they place their first booking."
          />
        </div>
      )}
    </div>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <td
      className={cn(
        "px-5 py-3 align-middle",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </td>
  );
}

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}
