"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, Download, Filter, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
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
  cancellationReason?: string | null;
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
  const { toast } = useToast();
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = React.useState<AdminBookingListRow | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [rejectError, setRejectError] = React.useState<string | null>(null);

  async function handleConfirm(row: AdminBookingListRow) {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/bookings/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not confirm booking",
          description: data.error ?? "Please try again.",
          tone: "error",
        });
        return;
      }
      toast({
        title: "Booking confirmed",
        description: `${row.reference} (${row.customerName}) has been confirmed.`,
        tone: "success",
      });
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Unable to confirm booking right now.",
        tone: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  function openRejectModal(row: AdminBookingListRow) {
    setRejectTarget(row);
    setRejectReason("");
    setRejectError(null);
  }

  async function handleRejectSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    const trimmed = rejectReason.trim();
    if (trimmed.length < 3) {
      setRejectError("Please enter a rejection reason (at least 3 characters).");
      return;
    }

    setBusyId(rejectTarget.id);
    setRejectError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${rejectTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", reason: trimmed }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setRejectError(data.error ?? "Could not reject booking.");
        return;
      }
      toast({
        title: "Booking rejected",
        description: `${rejectTarget.reference} was cancelled with reason recorded.`,
        tone: "success",
      });
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } catch {
      setRejectError("Network error while rejecting booking.");
    } finally {
      setBusyId(null);
    }
  }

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
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update((params) => {
              if (query.trim()) params.set("q", query.trim());
              else params.delete("q");
            });
          }}
          className="min-w-0 flex-1"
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

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <div className="w-full sm:w-48">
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
              className="text-[0.875rem]"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-full sm:w-44">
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
              className="text-[0.875rem]"
            >
              {PAYMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant="secondary"
            size="md"
            className="h-11 shrink-0"
            onClick={exportCsv}
          >
            <Download className="size-4" aria-hidden="true" />
            Export
          </Button>

          <Button
            variant="secondary"
            size="md"
            className="h-11 shrink-0 px-3"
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

      {/* Table (Desktop & Tablet) / Cards (Mobile) */}
      {rows.length ? (
        <>
          <div className="space-y-3 md:hidden">
            {rows.map((row) => (
              <div
                key={row.id}
                className="rounded-[var(--radius-lg)] border border-line bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[0.8125rem] font-semibold text-ink-900">
                      {row.reference}
                    </span>
                    <p className="mt-0.5 text-[0.875rem] font-medium text-ink-900">
                      {row.customerName}
                    </p>
                    <p className="text-[0.8125rem] text-ink-600">
                      {row.serviceName} · {row.city || "—"}
                    </p>
                  </div>
                  <span className="text-[0.9375rem] font-bold text-ink-900 tabular">
                    {formatINR(row.totalMinor)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <BookingStatusBadge status={row.status} />
                  <PaymentStatusBadge status={row.paymentStatus} />
                  {row.paymentMethod === "cash_after_service" ? (
                    <Badge variant="outline" size="sm">
                      Cash
                    </Badge>
                  ) : null}
                </div>

                {row.status === "cancelled" && row.cancellationReason ? (
                  <p className="text-[0.75rem] text-ink-500">
                    Reason: {row.cancellationReason}
                  </p>
                ) : null}

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <span className="text-[0.75rem] text-ink-500 tabular">
                    {formatDate(row.scheduledDate)} · {row.scheduledSlot}
                  </span>
                  {row.status === "pending_confirmation" ? (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === row.id}
                        onClick={() => void handleConfirm(row)}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === row.id}
                        onClick={() => openRejectModal(row)}
                        className="border-danger-200 text-danger-700 hover:bg-danger-50 hover:border-danger-300"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas-2">
                    <Th>Reference</Th>
                    <Th>Customer</Th>
                    <Th>Service</Th>
                    <Th>Status</Th>
                    <Th>Payment</Th>
                    <Th align="right">Amount</Th>
                    <Th align="right">Scheduled</Th>
                    <Th align="right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors duration-150 hover:bg-canvas-2/60"
                    >
                      <Td>
                        <span className="font-mono text-[0.75rem] font-semibold text-ink-900">
                          {row.reference}
                        </span>
                      </Td>
                      <Td>
                        <span className="block text-[0.875rem] font-medium text-ink-800">
                          {row.customerName}
                        </span>
                        <span className="block text-[0.75rem] text-ink-400">
                          {row.city || "—"}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[0.8125rem] leading-snug text-ink-600">
                          {row.serviceName}
                        </span>
                      </Td>
                      <Td>
                        <BookingStatusBadge status={row.status} />
                        {row.status === "cancelled" && row.cancellationReason ? (
                          <p className="mt-1 max-w-[12rem] text-[0.75rem] text-ink-500">
                            Reason: {row.cancellationReason}
                          </p>
                        ) : null}
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-1">
                          <PaymentStatusBadge status={row.paymentStatus} />
                          {row.paymentMethod === "cash_after_service" ? (
                            <Badge variant="outline" size="sm">
                              Cash
                            </Badge>
                          ) : null}
                        </div>
                      </Td>
                      <Td align="right">
                        <span className="whitespace-nowrap text-[0.875rem] font-semibold text-ink-900 tabular">
                          {formatINR(row.totalMinor)}
                        </span>
                      </Td>
                      <Td align="right">
                        <span className="whitespace-nowrap text-[0.8125rem] text-ink-500 tabular">
                          {formatDate(row.scheduledDate)}
                        </span>
                        <span className="block text-[0.6875rem] text-ink-400">
                          {row.scheduledSlot}
                        </span>
                      </Td>
                      <Td align="right">
                        {row.status === "pending_confirmation" ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              disabled={busyId === row.id}
                              onClick={() => void handleConfirm(row)}
                              className="h-8 px-2.5 text-[0.75rem]"
                            >
                              <Check className="size-3.5" aria-hidden="true" />
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === row.id}
                              onClick={() => openRejectModal(row)}
                              className="h-8 border-danger-200 px-2.5 text-[0.75rem] text-danger-700 hover:border-danger-300 hover:bg-danger-50"
                            >
                              <X className="size-3.5" aria-hidden="true" />
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[0.75rem] text-ink-400">—</span>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            icon={<Filter className="size-5" strokeWidth={1.7} />}
            title="No bookings match these filters"
            description="Adjust the search term or clear the status and payment filters to see more bookings."
          />
        </div>
      )}

      {/* Reject booking dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent size="md" className="overflow-hidden p-0">
          <DialogHeader className="bg-canvas-2/60">
            <div className="flex items-start gap-3.5 pr-8">
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-danger-50 text-danger-600"
                aria-hidden="true"
              >
                <AlertTriangle className="size-5" strokeWidth={1.8} />
              </span>
              <div>
                <DialogTitle>Reject booking</DialogTitle>
                <DialogDescription className="mt-1">
                  Cancel this booking and send the reason to the customer&apos;s notifications.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={(e) => void handleRejectSubmit(e)}>
            <div className="space-y-4 px-6 py-5">
              {rejectTarget ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-line bg-canvas-2/70 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.75rem] font-bold text-ink-900">
                        {rejectTarget.reference}
                      </span>
                      <span className="text-ink-300">&middot;</span>
                      <span className="truncate text-[0.8125rem] font-semibold text-ink-800">
                        {rejectTarget.customerName}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[0.75rem] text-ink-500">
                      {rejectTarget.serviceName} · {formatDate(rejectTarget.scheduledDate)} ({rejectTarget.scheduledSlot})
                    </p>
                  </div>
                  <span className="font-heading text-[0.9375rem] font-bold text-ink-900 tabular">
                    {formatINR(rejectTarget.totalMinor)}
                  </span>
                </div>
              ) : null}

              <div className="space-y-2">
                <span className="block text-[0.75rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Quick reasons
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "No technician available in this slot",
                    "Service area temporarily unavailable",
                    "Customer requested cancellation",
                  ].map((preset) => {
                    const active = rejectReason === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRejectReason(preset)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-[0.75rem] transition-colors",
                          active
                            ? "border-danger-300 bg-danger-50 font-semibold text-danger-800"
                            : "border-line bg-white text-ink-600 hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-800",
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="reject-booking-reason"
                    className="block text-[0.8125rem] font-semibold text-ink-800"
                  >
                    Reason for rejection
                  </label>
                  <span className="text-[0.75rem] text-ink-400 tabular">
                    {rejectReason.trim().length}/500
                  </span>
                </div>
                <Textarea
                  id="reject-booking-reason"
                  rows={3}
                  maxLength={500}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. No technician available in this time slot"
                  className="resize-none"
                  required
                />
                <p className="text-[0.75rem] text-ink-400">
                  Saved in the database and visible on the customer&apos;s booking &amp; notification panel.
                </p>
              </div>

              {rejectError ? (
                <p className="rounded-[var(--radius-sm)] border border-danger-200 bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700">
                  {rejectError}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-line bg-canvas-2/60 px-6 py-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="md"
                disabled={Boolean(rejectTarget && busyId === rejectTarget.id)}
                className="bg-danger-600 text-white hover:bg-danger-700"
              >
                Reject booking
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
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
        "whitespace-nowrap px-2.5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400",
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
        "px-2.5 py-3 align-middle",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </td>
  );
}
