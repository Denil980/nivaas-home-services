import type { Metadata } from "next";
import { Mail, Phone, ShieldCheck } from "lucide-react";
import { ProfessionalActions } from "@/components/admin/professional-actions";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminProfessionals } from "@/server/admin-repo";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Professionals",
};

const statusConfig: Record<
  string,
  { label: string; variant: "neutral" | "brand" | "success" | "danger" }
> = {
  pending_review: { label: "Pending review", variant: "neutral" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  suspended: { label: "Suspended", variant: "danger" },
};

export default async function AdminProfessionalsPage() {
  const professionals = await getAdminProfessionals();

  const pending = professionals.filter((p) => p.status === "pending_review");
  const active = professionals.filter((p) => p.status === "approved");
  const inactive = professionals.filter(
    (p) => p.status === "rejected" || p.status === "suspended",
  );

  return (
    <div className="space-y-6">
      <section aria-labelledby="pending-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2
            id="pending-heading"
            className="font-heading text-[1rem] font-bold text-ink-900"
          >
            Awaiting approval
          </h2>
          {pending.length ? (
            <Badge variant="neutral" size="sm">
              {pending.length} pending
            </Badge>
          ) : null}
        </div>

        {pending.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((pro) => (
              <article
                key={pro.id}
                className="rounded-[var(--radius-lg)] border border-line bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas-2 font-heading text-[0.9375rem] font-bold text-ink-700">
                    {pro.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-[0.9375rem] font-bold text-ink-900">
                      {pro.name}
                    </p>
                    <p className="mt-0.5 truncate text-[0.8125rem] text-ink-500">
                      {pro.email ?? "No email on record"}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-3 text-[0.8125rem]">
                  <div>
                    <dt className="text-ink-400">Experience</dt>
                    <dd className="mt-0.5 font-medium text-ink-800">
                      {pro.experienceYears} years
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-400">Applied</dt>
                    <dd className="mt-0.5 font-medium text-ink-800">
                      {formatDate(pro.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  {pro.phone ? (
                    <a
                      href={`tel:${pro.phone}`}
                      className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-600 transition-colors duration-150 hover:text-brand-700"
                    >
                      <Phone className="size-3.5 text-ink-400" strokeWidth={1.8} aria-hidden="true" />
                      {pro.phone}
                    </a>
                  ) : null}
                  {pro.email ? (
                    <a
                      href={`mailto:${pro.email}`}
                      className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-600 transition-colors duration-150 hover:text-brand-700"
                    >
                      <Mail className="size-3.5 text-ink-400" strokeWidth={1.8} aria-hidden="true" />
                      Email
                    </a>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  <ProfessionalActions
                    professionalId={pro.id}
                    currentStatus={pro.status}
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[var(--radius-lg)] border border-line bg-white">
            <EmptyState
              icon={<ShieldCheck className="size-5" strokeWidth={1.7} />}
              title="No applications are waiting for review"
              description="New partner registrations appear here for document verification before they can receive bookings."
              compact
            />
          </div>
        )}
      </section>

      <section aria-labelledby="active-heading">
        <h2
          id="active-heading"
          className="mb-3 font-heading text-[1rem] font-bold text-ink-900"
        >
          Approved professionals
        </h2>

        {active.length ? (
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas-2">
                    <Th>Professional</Th>
                    <Th>Status</Th>
                    <Th>Experience</Th>
                    <Th>Commission</Th>
                    <Th>Rating</Th>
                    <Th align="right">Jobs</Th>
                    <Th align="right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {active.map((pro) => (
                    <tr key={pro.id} className="transition-colors duration-150 hover:bg-canvas-2/60">
                      <Td>
                        <p className="text-[0.875rem] font-semibold text-ink-900">
                          {pro.name}
                        </p>
                        <p className="text-[0.75rem] text-ink-400">
                          {pro.email ?? "—"}
                        </p>
                      </Td>
                      <Td>
                        <Badge variant={statusConfig[pro.status].variant} size="sm">
                          {statusConfig[pro.status].label}
                        </Badge>
                      </Td>
                      <Td>
                        <span className="text-[0.875rem] text-ink-700">
                          {pro.experienceYears} yrs
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.875rem] text-ink-700 tabular">
                          {pro.commissionPercent}%
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.875rem] text-ink-700 tabular">
                          {pro.ratingCount > 0
                            ? `${pro.ratingAverage.toFixed(1)} (${pro.ratingCount})`
                            : "—"}
                        </span>
                      </Td>
                      <Td align="right">
                        <span className="text-[0.875rem] text-ink-700 tabular">
                          {pro.totalJobsCompleted}
                        </span>
                      </Td>
                      <Td align="right">
                        <ProfessionalActions
                          professionalId={pro.id}
                          currentStatus={pro.status}
                        />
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
              title="No approved professionals yet"
              description="Approved partners appear here with their commission, rating and completed job count."
              compact
            />
          </div>
        )}
      </section>

      {inactive.length ? (
        <section aria-labelledby="inactive-heading">
          <h2
            id="inactive-heading"
            className="mb-3 font-heading text-[1rem] font-bold text-ink-900"
          >
            Rejected and suspended
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas-2">
                    <Th>Professional</Th>
                    <Th>Status</Th>
                    <Th align="right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {inactive.map((pro) => (
                    <tr key={pro.id}>
                      <Td>
                        <p className="text-[0.875rem] font-semibold text-ink-900">
                          {pro.name}
                        </p>
                        <p className="text-[0.75rem] text-ink-400">
                          {pro.email ?? "—"}
                        </p>
                      </Td>
                      <Td>
                        <Badge variant={statusConfig[pro.status].variant} size="sm">
                          {statusConfig[pro.status].label}
                        </Badge>
                      </Td>
                      <Td align="right">
                        <ProfessionalActions
                          professionalId={pro.id}
                          currentStatus={pro.status}
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}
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
