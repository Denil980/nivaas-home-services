"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Filter, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/status";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { BookingStatus, PaymentStatus } from "@/lib/types";

export interface AdminBookingListRow {
  id: string;
  reference: string;
  customerName: string;
  serviceName: string;
  city: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: "online" | "cash_after_service";
  totalMinor: number;
  scheduledDate: string;
  scheduledSlot: string;
  createdAt: string;
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "pending_confirmation", label: "Awaiting confirmation" },
  { value: "confirmed", label: "Confirmed" },
  { value: "assigned", label: "Professional assigned" },
  { value: "on_the_way", label: "On the way" },
  { value: "arrived", label: "Arrived" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All payments" },
  { value: "unpaid", label: "Unpaid" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "partially_refunded", label: "Partially refunded" },
  { value: "refunded", label: "Refunded" },
];

export function AdminBookingTable({
  rows,
  total,
}: {
  rows: AdminBookingListRow[];
  total: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");

  const update = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    const search = params.toString();
    router.push(search ? `/admin/bookings?${search}` : "/admin/bookings", {
      scroll: false,
    });
  };

  const exportCsv = () => {
    const header = [
      "Reference",
      "Customer",
      "Service",
      "City",
      "Status",
      "Payment",
      "Method",
      "Amount",
      "Scheduled",
      "Created",
    ];
    const lines = rows.map((row) =>
      [
        row.reference,
        row.customerName,
        row.serviceName,
        row.city,
        row.status,
        row.paymentStatus,
        row.paymentMethod,
        (row.totalMinor / 100).toFixed(2),
        `${row.scheduledDate} ${row.scheduledSlot}`,
        row.createdAt.slice(0, 10),
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nivaas-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update((params) => {
              if (query.trim()) params.set("q", query.trim());
              else params.delete("q");
            });
          }}
          className="flex-1"
          role="search"
        >
          <label htmlFor="admin-booking-search" className="sr-only">
            Search bookings
          </label>
          <Input
            id="admin-booking-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by reference, customer or service"
            icon={<Search />}
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="admin-status-filter" className="sr-only">
            Filter by status
          </label>
          <Select
            id="admin-status-filter"
            value={searchParams.get("status") ?? ""}
            onChange={(event) =>
              update((params) => {
                if (event.target.value) params.set("status", event.target.value);
                else params.delete("status");
              })
            }
            className="w-auto min-w-[11rem]"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <label htmlFor="admin-payment-filter" className="sr-only">
            Filter by payment status
          </label>
          <Select
            id="admin-payment-filter"
            value={searchParams.get("payment") ?? ""}
            onChange={(event) =>
              update((params) => {
                if (event.target.value) params.set("payment", event.target.value);
                else params.delete("payment");
              })
            }
            className="w-auto min-w-[10rem]"
          >
            {PAYMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Button variant="secondary" size="md" onClick={exportCsv}>
            <Download className="size-4" aria-hidden="true" />
            Export
          </Button>

          <Button
            variant="secondary"
            size="md"
            onClick={() => router.refresh()}
            aria-label="Refresh bookings"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Active filter summary */}
      <p className="text-[0.8125rem] text-ink-500">
        Showing {rows.length} of {total} bookings
        {searchParams.get("q")
          ? ` matching "${searchParams.get("q")}"`
          : ""}
        .
      </p>

      {/* Table */}
      {rows.length ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-left">
              <thead>
                <tr className="border-b border-line bg-canvas-2">
                  <Th>Reference</Th>
                  <Th>Customer</Th>
                  <Th>Service</Th>
                  <Th>City</Th>
                  <Th>Status</Th>
                  <Th>Payment</Th>
                  <Th align="right">Amount</Th>
                  <Th align="right">Scheduled</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors duration-150 hover:bg-canvas-2/60"
                  >
                    <Td>
                      <span className="font-mono text-[0.8125rem] font-semibold text-ink-900">
                        {row.reference}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-800">
                        {row.customerName}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-600">
                        {row.serviceName}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-600">
                        {row.city || "—"}
                      </span>
                    </Td>
                    <Td>
                      <BookingStatusBadge status={row.status} />
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1.5">
                        <PaymentStatusBadge status={row.paymentStatus} />
                        {row.paymentMethod === "cash_after_service" ? (
                          <Badge variant="outline" size="sm">
                            Cash
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] font-semibold text-ink-900 tabular">
                        {formatINR(row.totalMinor)}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.8125rem] text-ink-500 tabular">
                        {formatDate(row.scheduledDate)}
                      </span>
                      <span className="block text-[0.6875rem] text-ink-400">
                        {row.scheduledSlot}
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
            icon={<Filter className="size-5" strokeWidth={1.7} />}
            title="No bookings match these filters"
            description="Adjust the search term or clear the status and payment filters to see more bookings."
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
