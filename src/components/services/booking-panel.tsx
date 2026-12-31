"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Clock3,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDuration, formatINR } from "@/lib/utils";
import type { ServiceLocationSummary } from "@/lib/types";

interface BookingPanelService {
  id: string;
  slug: string;
  name: string;
  pricingModel: "fixed" | "starting_from" | "inspection" | "quotation";
  basePriceMinor: number;
  maxPriceMinor: number | null;
  durationMinutes: number;
  packages: {
    id: string;
    name: string;
    description: string | null;
    priceMinor: number;
    originalPriceMinor: number | null;
    durationMinutes: number | null;
    inclusions: string[];
    isRecommended: boolean;
  }[];
  addons: {
    id: string;
    name: string;
    description: string | null;
    priceMinor: number;
    durationMinutes: number;
  }[];
}

export function BookingPanel({
  service,
  locations,
  activeLocation,
  cashAfterServiceEnabled,
  onlinePaymentEnabled,
  availableInLocation,
}: {
  service: BookingPanelService;
  locations: ServiceLocationSummary[];
  activeLocation?: ServiceLocationSummary | null;
  cashAfterServiceEnabled: boolean;
  onlinePaymentEnabled: boolean;
  availableInLocation: boolean;
}) {
  const router = useRouter();
  const [selectedPackageId, setSelectedPackageId] = React.useState<string>(
    service.packages.find((p) => p.isRecommended)?.id ??
      service.packages[0]?.id ??
      "",
  );
  const [addonQuantities, setAddonQuantities] = React.useState<
    Record<string, number>
  >({});

  const selectedPackage = service.packages.find(
    (p) => p.id === selectedPackageId,
  );

  const baseMinor = selectedPackage
    ? selectedPackage.priceMinor
    : service.basePriceMinor;

  const addonsTotal = service.addons.reduce(
    (sum, addon) => sum + addon.priceMinor * (addonQuantities[addon.id] ?? 0),
    0,
  );
  const totalMinor = baseMinor + addonsTotal;

  const setAddonQuantity = (addonId: string, next: number) => {
    setAddonQuantities((prev) => ({
      ...prev,
      [addonId]: Math.max(0, Math.min(5, next)),
    }));
  };

  const proceed = () => {
    const params = new URLSearchParams();
    if (selectedPackageId) params.set("package", selectedPackageId);
    const chosen = Object.entries(addonQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => `${id}:${qty}`);
    if (chosen.length) params.set("addons", chosen.join(","));
    if (activeLocation) params.set("location", activeLocation.slug);
    router.push(`/book/${service.slug}?${params.toString()}`);
  };

  const priceLabel = (() => {
    if (service.pricingModel === "quotation") return "Quoted after inspection";
    if (service.pricingModel === "inspection")
      return "Inspection fee, quoted after visit";
    if (service.pricingModel === "starting_from" && !selectedPackage)
      return "Starting price";
    return "Price";
  })();

  return (
    <div className="lg:sticky lg:top-28">
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 shadow-sm">
        {/* Price header */}
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-400">
              {priceLabel}
            </p>
            <p className="mt-1 font-heading text-[1.5rem] font-extrabold leading-none tracking-[-0.02em] text-ink-900">
              {service.pricingModel === "quotation" ? (
                "On request"
              ) : (
                formatINR(totalMinor)
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-500">
            <Clock3 className="size-3.5 text-ink-400" strokeWidth={1.7} aria-hidden="true" />
            {formatDuration(
              (selectedPackage?.durationMinutes ?? service.durationMinutes) +
                service.addons.reduce(
                  (s, a) => s + a.durationMinutes * (addonQuantities[a.id] ?? 0),
                  0,
                ),
            )}
          </span>
        </div>

        {service.pricingModel === "starting_from" &&
        service.maxPriceMinor &&
        service.maxPriceMinor > service.basePriceMinor &&
        !selectedPackage ? (
          <p className="mt-1.5 text-[0.75rem] text-ink-400">
            Most jobs fall between {formatINR(service.basePriceMinor)} and{" "}
            {formatINR(service.maxPriceMinor)}
          </p>
        ) : null}

        {/* Location notice */}
        {!activeLocation ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-line bg-canvas-2 p-3">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-ink-400"
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <p className="text-[0.8125rem] leading-relaxed text-ink-600">
              Select your city to check availability before booking.
            </p>
          </div>
        ) : !availableInLocation ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-warn-50 bg-warn-50 p-3">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-warn-600"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <p className="text-[0.8125rem] leading-relaxed text-warn-600">
              This service is not currently offered in {activeLocation.city}. You
              can request a serviceability check for your address.
            </p>
          </div>
        ) : null}

        {/* Packages */}
        {service.packages.length ? (
          <fieldset className="mt-5">
            <legend className="mb-2.5 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
              Choose a package
            </legend>
            <div className="space-y-2">
              {service.packages.map((pkg) => {
                const selected = pkg.id === selectedPackageId;
                return (
                  <label
                    key={pkg.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-sm)] border p-3 transition-colors duration-150",
                      selected
                        ? "border-brand-500 bg-brand-50/60"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="package"
                      value={pkg.id}
                      checked={selected}
                      onChange={() => setSelectedPackageId(pkg.id)}
                      className="mt-0.5 size-4 shrink-0 border-line-strong accent-brand-700"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[0.875rem] font-semibold text-ink-900">
                          {pkg.name}
                        </span>
                        <span className="shrink-0 text-[0.875rem] font-bold text-ink-900">
                          {formatINR(pkg.priceMinor)}
                        </span>
                      </span>
                      {pkg.description ? (
                        <span className="mt-0.5 block text-[0.75rem] leading-relaxed text-ink-500">
                          {pkg.description}
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {/* Add-ons */}
        {service.addons.length ? (
          <fieldset className="mt-5">
            <legend className="mb-2.5 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
              Optional add-ons
            </legend>
            <div className="divide-y divide-line rounded-[var(--radius-sm)] border border-line">
              {service.addons.map((addon) => {
                const qty = addonQuantities[addon.id] ?? 0;
                return (
                  <div key={addon.id} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.875rem] font-semibold text-ink-900">
                        {addon.name}
                      </p>
                      <p className="text-[0.75rem] text-ink-500">
                        {formatINR(addon.priceMinor)}
                        {addon.durationMinutes
                          ? ` · +${formatDuration(addon.durationMinutes)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAddonQuantity(addon.id, qty - 1)}
                        disabled={qty === 0}
                        aria-label={`Remove one ${addon.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-[var(--radius-xs)] border border-line-strong text-ink-600 transition-colors duration-150 hover:bg-canvas-2 disabled:opacity-40"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span
                        className="w-6 text-center text-[0.875rem] font-semibold text-ink-900 tabular"
                        aria-live="polite"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddonQuantity(addon.id, qty + 1)}
                        aria-label={`Add one ${addon.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-[var(--radius-xs)] border border-line-strong text-ink-600 transition-colors duration-150 hover:bg-canvas-2"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {/* Price summary */}
        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[0.875rem]">
          <div className="flex justify-between">
            <dt className="text-ink-500">
              {selectedPackage ? selectedPackage.name : "Service"}
            </dt>
            <dd className="font-medium text-ink-900 tabular">
              {formatINR(baseMinor)}
            </dd>
          </div>
          {addonsTotal > 0 ? (
            <div className="flex justify-between">
              <dt className="text-ink-500">Add-ons</dt>
              <dd className="font-medium text-ink-900 tabular">
                {formatINR(addonsTotal)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-line pt-2">
            <dt className="font-semibold text-ink-900">Total</dt>
            <dd className="font-heading text-[1.0625rem] font-bold text-ink-900 tabular">
              {formatINR(totalMinor)}
            </dd>
          </div>
        </dl>

        <Button
          className="mt-5 w-full"
          size="lg"
          onClick={proceed}
          disabled={!activeLocation || !availableInLocation}
        >
          Continue to booking
        </Button>

        <ul className="mt-4 space-y-2">
          <li className="flex items-start gap-2 text-[0.75rem] leading-relaxed text-ink-500">
            <ShieldCheck
              className="mt-0.5 size-3.5 shrink-0 text-brand-600"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            Final price is confirmed before work starts. No hidden charges.
          </li>
          {cashAfterServiceEnabled || onlinePaymentEnabled ? (
            <li className="flex items-start gap-2 text-[0.75rem] leading-relaxed text-ink-500">
              <Check
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                strokeWidth={2}
                aria-hidden="true"
              />
              {onlinePaymentEnabled && cashAfterServiceEnabled
                ? "Pay online or in cash after service."
                : onlinePaymentEnabled
                  ? "Pay securely online."
                  : "Pay in cash after service."}
            </li>
          ) : null}
        </ul>
      </div>

      <Link
        href="/help"
        className="mt-3 block text-center text-[0.8125rem] font-medium text-ink-500 transition-colors duration-150 hover:text-brand-700"
      >
        Questions about this service? Ask our support team
      </Link>
    </div>
  );
}
