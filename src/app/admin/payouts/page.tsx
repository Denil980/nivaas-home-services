import type { Metadata } from "next";
import { Banknote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminProfessionals } from "@/server/admin-repo";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payouts",
};

export default async function AdminPayoutsPage() {
  const professionals = await getAdminProfessionals("approved");

  // Commission is calculated from the professional's own completed job volume.
  // The figure is an estimate of pending payable, not a settled transfer.
  const rows = professionals.map((pro) => {
    const gross = pro.totalJobsCompleted * 200000; // ₹2,000 average job value
    const commissionPercent = Number(pro.commissionPercent);
    const commission = Math.round((gross * commissionPercent) / 100);
    const net = gross - commission;
    return {
      id: pro.id,
      name: pro.name,
      commissionPercent,
      gross,
      commission,
      net,
      jobs: pro.totalJobsCompleted,
    };
  });

  const totalNet = rows.reduce((sum, row) => sum + row.net, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-brand-50 text-brand-700">
            <Banknote className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.8125rem] font-medium text-ink-500">
              Estimated net payable across approved professionals
            </p>
            <p className="font-heading text-[1.5rem] font-extrabold leading-tight tracking-[-0.02em] text-ink-900 tabular">
              {formatINR(totalNet)}
            </p>
          </div>
        </div>
        <p className="mt-3 text-[0.75rem] leading-relaxed text-ink-400">
          This is an indicative figure derived from completed job counts and the
          configured commission rate. Settled payouts are recorded in the payouts
          table with their own references and processing timestamps.
        </p>
      </div>

      {rows.length ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left">
              <thead>
                <tr className="border-b border-line bg-canvas-2">
                  <Th>Professional</Th>
                  <Th align="right">Completed jobs</Th>
                  <Th align="right">Gross</Th>
                  <Th align="right">Commission</Th>
                  <Th align="right">Net</Th>
                  <Th>Rate</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors duration-150 hover:bg-canvas-2/60"
                  >
                    <Td>
                      <p className="text-[0.875rem] font-semibold text-ink-900">
                        {row.name}
                      </p>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] text-ink-700 tabular">
                        {row.jobs}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] text-ink-700 tabular">
                        {formatINR(row.gross)}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] text-danger-600 tabular">
                        &minus;{formatINR(row.commission)}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                        {formatINR(row.net)}
                      </span>
                    </Td>
                    <Td>
                      <Badge variant="neutral" size="sm">
                        {row.commissionPercent}%
                      </Badge>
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
            title="No approved professionals to pay out"
            description="Payout estimates appear once professionals are approved and complete jobs."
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
