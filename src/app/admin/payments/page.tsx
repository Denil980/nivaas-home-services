import type { Metadata } from "next";
import { Banknote, CreditCard, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PaymentStatusBadge } from "@/components/ui/status";
import {
  getAdminPayments,
  getAdminRefunds,
} from "@/server/admin-repo";
import { formatDateTime, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payments",
};

const refundTone: Record<string, "neutral" | "brand" | "success" | "danger"> = {
  requested: "neutral",
  approved: "brand",
  processing: "brand",
  completed: "success",
  failed: "danger",
  rejected: "danger",
};

export default async function AdminPaymentsPage() {
  const [payments, refunds] = await Promise.all([
    getAdminPayments(100),
    getAdminRefunds(),
  ]);

  const collected = payments
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amountMinor, 0);
  const outstanding = payments
    .filter(
      (payment) =>
        payment.status === "pending" || payment.status === "unpaid",
    )
    .reduce((sum, payment) => sum + payment.amountMinor, 0);
  const refunded = refunds
    .filter((refund) => refund.status === "completed")
    .reduce((sum, refund) => sum + refund.amountMinor, 0);

  return (
    <div className="space-y-6">
      <section aria-label="Payment summary">
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Collected"
            value={formatINR(collected)}
            Icon={CreditCard}
          />
          <SummaryCard
            label="Awaiting collection"
            value={formatINR(outstanding)}
            Icon={Wallet}
          />
          <SummaryCard
            label="Refunded"
            value={formatINR(refunded)}
            Icon={Banknote}
          />
        </div>
      </section>

      <section aria-labelledby="payments-heading">
        <h2
          id="payments-heading"
          className="mb-3 font-heading text-[1rem] font-bold text-ink-900"
        >
          Payment records
        </h2>

        {payments.length ? (
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas-2">
                    <Th>Booking</Th>
                    <Th>Customer</Th>
                    <Th>Method</Th>
                    <Th>Status</Th>
                    <Th align="right">Amount</Th>
                    <Th align="right">Receipt</Th>
                    <Th align="right">Recorded</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="transition-colors duration-150 hover:bg-canvas-2/60"
                    >
                      <Td>
                        <span className="font-mono text-[0.8125rem] font-semibold text-ink-900">
                          {payment.reference}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.875rem] text-ink-700">
                          {payment.customerName}
                        </span>
                      </Td>
                      <Td>
                        <Badge variant="outline" size="sm">
                          {payment.method === "cash_after_service"
                            ? "Cash after service"
                            : payment.provider}
                        </Badge>
                      </Td>
                      <Td>
                        <PaymentStatusBadge status={payment.status} />
                      </Td>
                      <Td align="right">
                        <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                          {formatINR(payment.amountMinor)}
                        </span>
                      </Td>
                      <Td align="right">
                        <span className="font-mono text-[0.75rem] text-ink-500">
                          {payment.receiptNumber ?? "—"}
                        </span>
                      </Td>
                      <Td align="right">
                        <span className="text-[0.8125rem] text-ink-500">
                          {formatDateTime(payment.createdAt)}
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
              title="No payment records yet"
              description="A payment record is created the moment a booking is placed."
            />
          </div>
        )}
      </section>

      <section aria-labelledby="refunds-heading">
        <h2
          id="refunds-heading"
          className="mb-3 font-heading text-[1rem] font-bold text-ink-900"
        >
          Refunds
        </h2>

        {refunds.length ? (
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas-2">
                    <Th>Booking</Th>
                    <Th>Customer</Th>
                    <Th>Reason</Th>
                    <Th>Status</Th>
                    <Th align="right">Amount</Th>
                    <Th align="right">Raised</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {refunds.map((refund) => (
                    <tr key={refund.id}>
                      <Td>
                        <span className="font-mono text-[0.8125rem] font-semibold text-ink-900">
                          {refund.reference}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.875rem] text-ink-700">
                          {refund.customerName}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.8125rem] text-ink-600">
                          {refund.reason ?? "—"}
                        </span>
                      </Td>
                      <Td>
                        <Badge
                          variant={refundTone[refund.status] ?? "neutral"}
                          size="sm"
                        >
                          {refund.status.replace(/_/g, " ")}
                        </Badge>
                      </Td>
                      <Td align="right">
                        <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                          {formatINR(refund.amountMinor)}
                        </span>
                      </Td>
                      <Td align="right">
                        <span className="text-[0.8125rem] text-ink-500">
                          {formatDateTime(refund.createdAt)}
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
              title="No refunds have been processed"
              description="Refund requests raised from a booking appear here for review."
              compact
            />
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  Icon,
}: {
  label: string;
  value: string;
  Icon: typeof CreditCard;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-brand-50 text-brand-700">
          <Icon className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <p className="text-[0.8125rem] font-medium text-ink-500">{label}</p>
      </div>
      <p className="mt-3 font-heading text-[1.5rem] font-extrabold leading-none tracking-[-0.02em] text-ink-900 tabular">
        {value}
      </p>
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
