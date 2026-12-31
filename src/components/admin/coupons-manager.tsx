"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Percent, Plus, Tag, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatINR } from "@/lib/utils";

export interface CouponItem {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  maxDiscountMinor: number | null;
  minOrderMinor: number;
  usageLimit: number | null;
  usageCount: number;
  perCustomerLimit: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
}

export function CouponsManager({ coupons }: { coupons: CouponItem[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [creating, setCreating] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discountType, setDiscountType] = React.useState<"percentage" | "flat">(
    "percentage",
  );
  const [valueInput, setValueInput] = React.useState("15");
  const [maxDiscountRupees, setMaxDiscountRupees] = React.useState("300");
  const [minOrderRupees, setMinOrderRupees] = React.useState("999");
  const [perCustomerLimit, setPerCustomerLimit] = React.useState("1");
  const [validTo, setValidTo] = React.useState("2027-03-31");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const numericVal = Math.max(1, Number(valueInput || 0));
      const discountValue =
        discountType === "flat" ? Math.round(numericVal * 100) : numericVal;

      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description,
          discountType,
          discountValue,
          maxDiscountMinor:
            discountType === "percentage" && maxDiscountRupees.trim()
              ? Math.round(Number(maxDiscountRupees) * 100)
              : null,
          minOrderMinor: Math.max(
            0,
            Math.round(Number(minOrderRupees || 0) * 100),
          ),
          perCustomerLimit: Math.max(1, Number(perCustomerLimit || 1)),
          validTo,
          isActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not add coupon",
          description: data.error ?? "Invalid coupon details.",
          tone: "error",
        });
        return;
      }

      toast({
        title: "Coupon added",
        description: `${code.toUpperCase()} is now saved.`,
        tone: "success",
      });
      setCreating(false);
      setCode("");
      setDescription("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(coupon: CouponItem) {
    if (!window.confirm(`Remove coupon "${coupon.code}" permanently?`)) return;
    setDeletingId(coupon.id);
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove coupon",
          description: data.error ?? "Unable to remove coupon.",
          tone: "error",
        });
        return;
      }
      toast({
        title: "Coupon removed",
        description: `${coupon.code} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const now = Date.now();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] text-ink-500">
          Coupons are validated against the live order value at checkout. Usage
          counts increment only when a booking is successfully created.
        </p>
        <Button type="button" onClick={() => setCreating((v) => !v)}>
          <Plus className="size-4" />
          Add coupon
        </Button>
      </div>

      {creating ? (
        <form
          onSubmit={handleCreate}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[1rem] font-bold text-ink-900">
              Add new coupon
            </h2>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Coupon code
              </label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. WELCOME15"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Discount type
              </label>
              <Select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "percentage" | "flat")
                }
                className="h-10 text-[0.875rem]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat amount (₹)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                {discountType === "percentage"
                  ? "Discount (%)"
                  : "Discount (₹)"}
              </label>
              <Input
                type="number"
                min={1}
                max={discountType === "percentage" ? 100 : undefined}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Max discount (₹, optional)
              </label>
              <Input
                type="number"
                min={0}
                value={maxDiscountRupees}
                onChange={(e) => setMaxDiscountRupees(e.target.value)}
                disabled={discountType === "flat"}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Minimum order (₹)
              </label>
              <Input
                type="number"
                min={0}
                value={minOrderRupees}
                onChange={(e) => setMinOrderRupees(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Per-customer limit
              </label>
              <Input
                type="number"
                min={1}
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Valid until
              </label>
              <DatePicker
                value={validTo}
                onValueChange={setValidTo}
                required
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Description
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 15% off first booking"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active immediately
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Create coupon"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreating(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {coupons.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {coupons.map((coupon) => {
            const expired = new Date(coupon.validTo).getTime() < now;
            const notStarted = new Date(coupon.validFrom).getTime() > now;
            const exhausted =
              coupon.usageLimit !== null &&
              coupon.usageCount >= coupon.usageLimit;

            const state = expired
              ? { label: "Expired", variant: "neutral" as const }
              : notStarted
                ? { label: "Scheduled", variant: "info" as const }
                : exhausted
                  ? { label: "Fully redeemed", variant: "danger" as const }
                  : coupon.isActive
                    ? { label: "Active", variant: "success" as const }
                    : { label: "Paused", variant: "neutral" as const };

            return (
              <article
                key={coupon.id}
                className="rounded-[var(--radius-lg)] border border-line bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-canvas-2 text-ink-600">
                      <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-mono text-[0.9375rem] font-bold text-ink-900">
                        {coupon.code}
                      </p>
                      <p className="text-[0.8125rem] text-ink-500">
                        {coupon.description ?? "No description"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge variant={state.variant} size="sm">
                      {state.label}
                    </Badge>
                    <button
                      type="button"
                      disabled={deletingId === coupon.id}
                      onClick={() => void handleDelete(coupon)}
                      className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
                      aria-label={`Remove ${coupon.code}`}
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline gap-2 border-y border-line py-3">
                  <Percent
                    className="size-4 shrink-0 text-ink-400"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="font-heading text-[1.25rem] font-extrabold text-ink-900">
                    {coupon.discountType === "percentage"
                      ? `${coupon.discountValue}%`
                      : formatINR(coupon.discountValue)}
                  </span>
                  {coupon.maxDiscountMinor ? (
                    <span className="text-[0.8125rem] text-ink-500">
                      up to {formatINR(coupon.maxDiscountMinor)}
                    </span>
                  ) : null}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.8125rem]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Minimum order</dt>
                    <dd className="font-medium text-ink-700 tabular">
                      {formatINR(coupon.minOrderMinor)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Redeemed</dt>
                    <dd className="font-medium text-ink-700 tabular">
                      {coupon.usageCount}
                      {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Per customer</dt>
                    <dd className="font-medium text-ink-700 tabular">
                      {coupon.perCustomerLimit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Valid until</dt>
                    <dd className="font-medium text-ink-700">
                      {formatDate(coupon.validTo)}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            title="No coupons configured"
            description="Create a coupon to run a promotion. Codes are checked against the order value at checkout."
            compact
          />
        </div>
      )}
    </div>
  );
}
