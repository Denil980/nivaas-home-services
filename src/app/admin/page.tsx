import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck,
  CircleDollarSign,
  Clock3,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import {
  BookingVolumeBarChart,
  RevenueAreaChart,
  StatusDonutChart,
} from "@/components/admin/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/status";
import {
  getBookingTrend,
  getStatusBreakdown,
  getTopServices,
} from "@/server/admin-repo";
import { getAdminBookings, getAdminMetrics } from "@/server/services-repo";
import { formatDate, formatINR } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function AdminDashboardPage() {
  const [metrics, trend, statusBreakdown, topServices, recentBookings] =
    await Promise.all([
      getAdminMetrics(),
      getBookingTrend(30),
      getStatusBreakdown(),
      getTopServices(5),
      getAdminBookings(8),
    ]);

  const metricsList = [
    {
      label: "Total bookings",
      value: metrics.totalBookings.toLocaleString("en-IN"),
      sub: `${metrics.activeBookings} currently active`,
      Icon: CalendarCheck,
      tone: "brand" as const,
      href: "/admin/bookings",
    },
    {
      label: "Revenue collected",
      value: formatINR(metrics.revenueMinor),
      sub: `${formatINR(metrics.pendingPaymentsMinor)} awaiting payment`,
      Icon: CircleDollarSign,
      tone: "success" as const,
      href: "/admin/payments",
    },
    {
      label: "Active professionals",
      value: metrics.activeProfessionals.toLocaleString("en-IN"),
      sub:
        metrics.pendingProfessionals > 0
          ? `${metrics.pendingProfessionals} awaiting approval`
          : "All applications reviewed",
      Icon: ShieldCheck,
      tone: "brand" as const,
      href: "/admin/professionals",
    },
    {
      label: "Customers",
      value: metrics.totalCustomers.toLocaleString("en-IN"),
      sub: `${metrics.newCustomersThisMonth} joined this month`,
      Icon: Users,
      tone: "neutral" as const,
      href: "/admin/customers",
    },
  ];

  const toneClasses = {
    brand: "bg-brand-50 text-brand-700",
    success: "bg-success-50 text-success-600",
    neutral: "bg-canvas-2 text-ink-500",
  };

  return (
    <div className="space-y-6">
      {/* Metric cards */}
      <section aria-label="Key metrics">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricsList.map((metric) => {
            const Icon = metric.Icon;
            return (
              <Link
                key={metric.label}
                href={metric.href}
                className="group rounded-[var(--radius-lg)] border border-line bg-white p-5 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)]",
                      toneClasses[metric.tone],
                    )}
                  >
                    <Icon className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <ArrowUpRight
                    className="size-4 text-ink-300 transition-colors duration-150 group-hover:text-brand-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-4 font-heading text-[1.5rem] font-extrabold leading-none tracking-[-0.02em] text-ink-900 tabular">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-[0.8125rem] font-medium text-ink-600">
                  {metric.label}
                </p>
                <p className="mt-1 text-[0.75rem] text-ink-400">{metric.sub}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Secondary figures */}
      <section
        aria-label="Operational summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryTile
          label="Completed bookings"
          value={metrics.completedBookings.toLocaleString("en-IN")}
          Icon={TrendingUp}
        />
        <SummaryTile
          label="Cancelled bookings"
          value={metrics.cancelledBookings.toLocaleString("en-IN")}
          Icon={Clock3}
        />
        <SummaryTile
          label="Refunds in progress"
          value={formatINR(metrics.refundsMinor)}
          Icon={Banknote}
        />
        <SummaryTile
          label="Open support tickets"
          value={metrics.openTickets.toLocaleString("en-IN")}
          Icon={UserPlus}
        />
      </section>

      {/* Charts */}
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-[1rem] font-bold text-ink-900">
                Revenue over the last 30 days
              </h2>
              <p className="mt-0.5 text-[0.8125rem] text-ink-500">
                Collected payments only. Pending and refunded amounts are excluded.
              </p>
            </div>
          </div>
          <RevenueAreaChart data={trend} />
        </div>

        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
          <h2 className="font-heading text-[1rem] font-bold text-ink-900">
            Bookings by status
          </h2>
          <p className="mt-0.5 mb-4 text-[0.8125rem] text-ink-500">
            Current distribution across the booking lifecycle.
          </p>
          <StatusDonutChart data={statusBreakdown} />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
          <h2 className="font-heading text-[1rem] font-bold text-ink-900">
            Booking volume
          </h2>
          <p className="mt-0.5 mb-4 text-[0.8125rem] text-ink-500">
            Bookings created per day over the last 30 days.
          </p>
          <BookingVolumeBarChart data={trend} />
        </div>

        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
          <h2 className="font-heading text-[1rem] font-bold text-ink-900">
            Top services by demand
          </h2>
          <p className="mt-0.5 mb-4 text-[0.8125rem] text-ink-500">
            Ranked by the number of bookings received.
          </p>
          {topServices.length ? (
            <ul className="space-y-3">
              {topServices.map((service, index) => {
                const max = topServices[0]?.bookings || 1;
                const percentage = Math.round((service.bookings / max) * 100);
                return (
                  <li key={service.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <Link
                        href={`/admin/services?q=${service.slug}`}
                        className="truncate text-[0.875rem] font-medium text-ink-900 transition-colors duration-150 hover:text-brand-700"
                      >
                        <span className="mr-2 text-[0.75rem] tabular text-ink-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {service.name}
                      </Link>
                      <span className="shrink-0 text-[0.8125rem] font-semibold text-ink-700 tabular">
                        {service.bookings}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas-3">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-[var(--radius-md)] border border-dashed border-line bg-canvas-2 px-4 py-8 text-center text-[0.875rem] text-ink-500">
              No services have been booked yet.
            </p>
          )}
        </div>
      </section>

      {/* Recent bookings */}
      <section className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-heading text-[1rem] font-bold text-ink-900">
              Recent bookings
            </h2>
            <p className="mt-0.5 text-[0.8125rem] text-ink-500">
              The eight most recently created bookings.
            </p>
          </div>
          <Link href="/admin/bookings">
            <Button variant="secondary" size="sm">
              View all
            </Button>
          </Link>
        </div>

        {recentBookings.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left">
              <thead>
                <tr className="border-b border-line bg-canvas-2">
                  <Th>Reference</Th>
                  <Th>Customer</Th>
                  <Th>Service</Th>
                  <Th>Status</Th>
                  <Th align="right">Amount</Th>
                  <Th align="right">Created</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentBookings.map((booking) => (
                  <tr key={booking.id} className="transition-colors duration-150 hover:bg-canvas-2/60">
                    <Td>
                      <Link
                        href={`/admin/bookings?q=${booking.reference}`}
                        className="font-mono text-[0.8125rem] font-semibold text-brand-700 hover:underline"
                      >
                        {booking.reference}
                      </Link>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-800">
                        {booking.customerName}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-600">
                        {booking.serviceName}
                      </span>
                    </Td>
                    <Td>
                      <BookingStatusBadge status={booking.status} />
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                        {formatINR(booking.totalMinor)}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.8125rem] text-ink-500">
                        {formatDate(booking.createdAt)}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-[0.875rem] text-ink-500">
            No bookings have been created yet.
          </p>
        )}
      </section>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  Icon,
}: {
  label: string;
  value: string;
  Icon: typeof TrendingUp;
}) {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-white px-4 py-3.5">
      <Icon
        className="size-4 shrink-0 text-ink-400"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="truncate text-[0.75rem] text-ink-500">{label}</p>
        <p className="font-heading text-[1.0625rem] font-bold text-ink-900 tabular">
          {value}
        </p>
      </div>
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
        "px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400",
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
