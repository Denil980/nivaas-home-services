"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Tag,
  Wallet,
} from "lucide-react";
import { BookingProgress } from "@/components/booking/booking-steps";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn, formatINR, isValidIndianPin, normalisePhone } from "@/lib/utils";
import type {
  AvailableSlot,
  PaymentMethod,
  ServiceLocationSummary,
} from "@/lib/types";

export interface BookableService {
  id: string;
  slug: string;
  name: string;
  pricingModel: "fixed" | "starting_from" | "inspection" | "quotation";
  basePriceMinor: number;
  maxPriceMinor: number | null;
  durationMinutes: number;
  categoryName: string;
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

interface SavedAddress {
  id: string;
  label: string;
  contactName: string;
  contactPhone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  areaName: string | null;
  city: string;
  state: string;
  pinCode: string;
  locationId: string | null;
}

interface FormState {
  packageId: string;
  addonQuantities: Record<string, number>;
  addressId: string | null;
  line1: string;
  line2: string;
  landmark: string;
  areaName: string;
  city: string;
  state: string;
  pinCode: string;
  contactName: string;
  contactPhone: string;
  locationId: string | null;
  date: string;
  slot: string;
  paymentMethod: PaymentMethod;
  couponCode: string;
  notes: string;
}

export function BookingWizard({
  service,
  locations,
  savedAddresses,
  slots,
  initialLocationSlug,
  initialPackageId,
  initialAddons,
  taxPercent,
  cashAfterServiceEnabled,
  onlinePaymentEnabled,
  authenticatedCustomerId,
}: {
  service: BookableService;
  locations: ServiceLocationSummary[];
  savedAddresses: SavedAddress[];
  slots: AvailableSlot[];
  initialLocationSlug?: string | null;
  initialPackageId?: string | null;
  initialAddons?: Record<string, number>;
  taxPercent: number;
  cashAfterServiceEnabled: boolean;
  onlinePaymentEnabled: boolean;
  authenticatedCustomerId?: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [couponResult, setCouponResult] = React.useState<{
    applied: boolean;
    message: string;
    discountMinor: number;
  } | null>(null);
  const [pinChecking, setPinChecking] = React.useState(false);

  const defaultAddress = savedAddresses[0];

  const [form, setForm] = React.useState<FormState>({
    packageId:
      initialPackageId ??
      service.packages.find((p) => p.isRecommended)?.id ??
      service.packages[0]?.id ??
      "",
    addonQuantities: initialAddons ?? {},
    addressId: defaultAddress?.id ?? null,
    line1: defaultAddress?.line1 ?? "",
    line2: defaultAddress?.line2 ?? "",
    landmark: defaultAddress?.landmark ?? "",
    areaName: defaultAddress?.areaName ?? "",
    city: defaultAddress?.city ?? locations[0]?.city ?? "",
    state: defaultAddress?.state ?? locations[0]?.state ?? "",
    pinCode: defaultAddress?.pinCode ?? "",
    contactName: defaultAddress?.contactName ?? "",
    contactPhone: defaultAddress?.contactPhone ?? "",
    locationId: defaultAddress?.locationId ?? null,
    date: "",
    slot: "",
    paymentMethod: onlinePaymentEnabled ? "online" : "cash_after_service",
    couponCode: "",
    notes: "",
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const selectedPackage = service.packages.find(
    (p) => p.id === form.packageId,
  );

  const addonsTotal = service.addons.reduce(
    (sum, a) => sum + a.priceMinor * (form.addonQuantities[a.id] ?? 0),
    0,
  );
  const subtotalMinor = selectedPackage
    ? selectedPackage.priceMinor
    : service.basePriceMinor;
  const grossMinor = subtotalMinor + addonsTotal;
  const discountMinor = couponResult?.applied ? couponResult.discountMinor : 0;
  const taxableMinor = Math.max(0, grossMinor - discountMinor);
  const taxMinor = Math.round((taxableMinor * taxPercent) / 100);
  const totalMinor = taxableMinor + taxMinor;

  const setAddonQuantity = (addonId: string, next: number) => {
    setForm((prev) => ({
      ...prev,
      addonQuantities: {
        ...prev.addonQuantities,
        [addonId]: Math.max(0, Math.min(5, next)),
      },
    }));
  };

  const applySavedAddress = (address: SavedAddress) => {
    setForm((prev) => ({
      ...prev,
      addressId: address.id,
      line1: address.line1,
      line2: address.line2 ?? "",
      landmark: address.landmark ?? "",
      areaName: address.areaName ?? "",
      city: address.city,
      state: address.state,
      pinCode: address.pinCode,
      contactName: address.contactName,
      contactPhone: address.contactPhone,
      locationId: address.locationId,
    }));
    setErrors({});
  };

  const verifyPin = async () => {
    if (!isValidIndianPin(form.pinCode)) {
      setErrors((prev) => ({
        ...prev,
        pinCode: "Enter a valid 6-digit PIN code.",
      }));
      return;
    }
    setPinChecking(true);
    try {
      const res = await fetch(
        `/api/locations/check-pin?pin=${encodeURIComponent(form.pinCode)}`,
      );
      const data = await res.json();
      if (data.serviceable && data.location) {
        setForm((prev) => ({
          ...prev,
          city: data.location.city,
          state: data.location.state,
          locationId: data.location.id,
        }));
        setErrors((prev) => {
          const next = { ...prev };
          delete next.pinCode;
          return next;
        });
        toast({
          title: "Address is serviceable",
          description: `We service ${data.location.city}.`,
          tone: "success",
        });
      } else {
        setErrors((prev) => ({
          ...prev,
          pinCode:
            "This PIN code is not in our service area yet. You can still continue and we will confirm availability.",
        }));
      }
    } catch {
      setErrors((prev) => ({
        ...prev,
        pinCode: "We could not verify this PIN code. Please try again.",
      }));
    } finally {
      setPinChecking(false);
    }
  };

  const validateStep = (index: number): boolean => {
    const next: Record<string, string> = {};

    if (index === 1) {
      if (!form.line1.trim()) next.line1 = "Enter the flat or house details.";
      if (!isValidIndianPin(form.pinCode))
        next.pinCode = "Enter a valid 6-digit PIN code.";
      if (!form.contactName.trim())
        next.contactName = "Enter the name of the person at the address.";
      const phone = normalisePhone(form.contactPhone);
      if (!/^\+91[6-9]\d{9}$/.test(phone))
        next.contactPhone = "Enter a valid 10-digit Indian mobile number.";
      if (!form.date) next.date = "Choose a date for the service.";
      if (!form.slot) next.slot = "Choose a time slot.";
    }

    if (index === 2) {
      const phone = normalisePhone(form.contactPhone);
      if (!/^\+91[6-9]\d{9}$/.test(phone))
        next.contactPhone = "Enter a valid 10-digit Indian mobile number.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) {
      toast({
        title: "Check the highlighted fields",
        description: "A few details still need your attention.",
        tone: "error",
      });
      return;
    }
    setStep((s) => Math.min(s + 1, 2));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitBooking = async () => {
    if (!validateStep(2)) return;
    setSubmitting(true);
    try {
      const payload = {
        serviceId: service.id,
        packageId: form.packageId || null,
        addons: Object.entries(form.addonQuantities)
          .filter(([, q]) => q > 0)
          .map(([id, quantity]) => ({ id, quantity })),
        locationId: form.locationId ?? locations[0]?.id,
        address: {
          line1: form.line1,
          line2: form.line2 || null,
          landmark: form.landmark || null,
          areaName: form.areaName || null,
          city: form.city,
          state: form.state,
          pinCode: form.pinCode,
          contactName: form.contactName,
          contactPhone: normalisePhone(form.contactPhone),
        },
        scheduledDate: form.date,
        scheduledSlot: form.slot,
        paymentMethod: form.paymentMethod,
        couponCode: couponResult?.applied ? form.couponCode : null,
        notes: form.notes || null,
      };

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "We could not create the booking",
          description: data.error ?? "Please check your details and try again.",
          tone: "error",
        });
        return;
      }

      router.push(`/booking/${data.id}/confirmed`);
    } catch {
      toast({
        title: "Something went wrong",
        description: "Please try again in a moment.",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const daySlots = slots.filter((d) => d.date === form.date);
  const availableSlots = daySlots.flatMap((d) => d.slots).filter((s) => s.available);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
      <div className="min-w-0">
        <BookingProgress current={step} />

        <div className="mt-8 rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-7">
          {/* ---------------- Step 1: service ---------------- */}
          {step === 0 ? (
            <section aria-labelledby="step-service">
              <h2
                id="step-service"
                className="font-heading text-[1.25rem] font-bold text-ink-900"
              >
                Confirm your service
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-ink-500">
                {service.name} · {service.categoryName}
              </p>

              {service.packages.length ? (
                <fieldset className="mt-6">
                  <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Package
                  </legend>
                  <div className="space-y-2.5">
                    {service.packages.map((pkg) => {
                      const selected = pkg.id === form.packageId;
                      return (
                        <label
                          key={pkg.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors duration-150",
                            selected
                              ? "border-brand-500 bg-brand-50/50"
                              : "border-line hover:border-line-strong",
                          )}
                        >
                          <input
                            type="radio"
                            name="package"
                            checked={selected}
                            onChange={() => set("packageId", pkg.id)}
                            className="mt-1 size-4 shrink-0 accent-brand-700"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-heading text-[0.9375rem] font-bold text-ink-900">
                                {pkg.name}
                              </span>
                              <span className="font-heading text-[0.9375rem] font-bold text-ink-900">
                                {formatINR(pkg.priceMinor)}
                              </span>
                            </span>
                            {pkg.description ? (
                              <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ink-500">
                                {pkg.description}
                              </span>
                            ) : null}
                            {pkg.inclusions.length ? (
                              <span className="mt-2 block space-y-1">
                                {pkg.inclusions.map((inc) => (
                                  <span
                                    key={inc}
                                    className="flex items-start gap-2 text-[0.8125rem] text-ink-600"
                                  >
                                    <Check
                                      className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                                      strokeWidth={2.2}
                                      aria-hidden="true"
                                    />
                                    {inc}
                                  </span>
                                ))}
                              </span>
                            ) : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              {service.addons.length ? (
                <fieldset className="mt-6">
                  <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Optional add-ons
                  </legend>
                  <div className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
                    {service.addons.map((addon) => {
                      const qty = form.addonQuantities[addon.id] ?? 0;
                      return (
                        <div key={addon.id} className="flex items-center gap-3 p-3.5">
                          <div className="min-w-0 flex-1">
                            <p className="text-[0.875rem] font-semibold text-ink-900">
                              {addon.name}
                            </p>
                            {addon.description ? (
                              <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-500">
                                {addon.description}
                              </p>
                            ) : null}
                            <p className="mt-1 text-[0.75rem] font-medium text-ink-600">
                              {formatINR(addon.priceMinor)}
                              {addon.durationMinutes
                                ? ` · +${addon.durationMinutes} min`
                                : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setAddonQuantity(addon.id, qty - 1)}
                              disabled={qty === 0}
                              aria-label={`Remove one ${addon.name}`}
                              className="inline-flex size-9 items-center justify-center rounded-[var(--radius-xs)] border border-line-strong text-ink-600 transition-colors duration-150 hover:bg-canvas-2 disabled:opacity-40"
                            >
                              <Minus className="size-3.5" aria-hidden="true" />
                            </button>
                            <span
                              className="w-7 text-center text-[0.875rem] font-semibold text-ink-900 tabular"
                              aria-live="polite"
                            >
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setAddonQuantity(addon.id, qty + 1)}
                              aria-label={`Add one ${addon.name}`}
                              className="inline-flex size-9 items-center justify-center rounded-[var(--radius-xs)] border border-line-strong text-ink-600 transition-colors duration-150 hover:bg-canvas-2"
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

              <div className="mt-7 flex justify-end">
                <Button size="lg" onClick={goNext}>
                  Continue
                  <ArrowRight className="size-[1.125rem]" aria-hidden="true" />
                </Button>
              </div>
            </section>
          ) : null}

          {/* ---------------- Step 2: schedule ---------------- */}
          {step === 1 ? (
            <section aria-labelledby="step-schedule">
              <h2
                id="step-schedule"
                className="font-heading text-[1.25rem] font-bold text-ink-900"
              >
                Where and when
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-ink-500">
                Tell us the service address and pick a slot.
              </p>

              {savedAddresses.length ? (
                <fieldset className="mt-6">
                  <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Saved addresses
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((address) => {
                      const selected = form.addressId === address.id;
                      return (
                        <button
                          key={address.id}
                          type="button"
                          onClick={() => applySavedAddress(address)}
                          aria-pressed={selected}
                          className={cn(
                            "rounded-[var(--radius-sm)] border px-3 py-2 text-left transition-colors duration-150",
                            selected
                              ? "border-brand-500 bg-brand-50 text-brand-800"
                              : "border-line-strong bg-white text-ink-700 hover:bg-canvas-2",
                          )}
                        >
                          <span className="block text-[0.8125rem] font-semibold">
                            {address.label}
                          </span>
                          <span className="block text-[0.6875rem] text-ink-500">
                            {address.line1}, {address.pinCode}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <div className="mt-6 space-y-5">
                <Field label="Flat, house or building" htmlFor="line1" required error={errors.line1}>
                  <Input
                    id="line1"
                    value={form.line1}
                    onChange={(e) => set("line1", e.target.value)}
                    invalid={Boolean(errors.line1)}
                    placeholder="Flat 402, Brigade Residency, 12th Main"
                    autoComplete="address-line1"
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Area or colony" htmlFor="areaName">
                    <Input
                      id="areaName"
                      value={form.areaName}
                      onChange={(e) => set("areaName", e.target.value)}
                      placeholder="Koramangala"
                      autoComplete="address-level3"
                    />
                  </Field>
                  <Field label="Landmark" htmlFor="landmark">
                    <Input
                      id="landmark"
                      value={form.landmark}
                      onChange={(e) => set("landmark", e.target.value)}
                      placeholder="Near the signal"
                    />
                  </Field>
                </div>

                <Field
                  label="PIN code"
                  htmlFor="pinCode"
                  required
                  error={errors.pinCode}
                  hint="We use this to confirm we operate in your area."
                >
                  <div className="flex gap-2">
                    <Input
                      id="pinCode"
                      value={form.pinCode}
                      onChange={(e) => set("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                      invalid={Boolean(errors.pinCode)}
                      placeholder="560034"
                      inputMode="numeric"
                      autoComplete="postal-code"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={verifyPin}
                      isLoading={pinChecking}
                      loadingLabel="Checking"
                      className="shrink-0"
                    >
                      Check
                    </Button>
                  </div>
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Contact name" htmlFor="contactName" required error={errors.contactName}>
                    <Input
                      id="contactName"
                      value={form.contactName}
                      onChange={(e) => set("contactName", e.target.value)}
                      invalid={Boolean(errors.contactName)}
                      placeholder="Full name"
                      autoComplete="name"
                    />
                  </Field>
                  <Field
                    label="Mobile number"
                    htmlFor="contactPhone"
                    required
                    error={errors.contactPhone}
                    hint="The professional will call this number before arriving."
                  >
                    <Input
                      id="contactPhone"
                      type="tel"
                      value={form.contactPhone}
                      onChange={(e) => set("contactPhone", e.target.value)}
                      invalid={Boolean(errors.contactPhone)}
                      placeholder="98111 12222"
                      inputMode="tel"
                      autoComplete="tel"
                      icon={<Phone />}
                    />
                  </Field>
                </div>
              </div>

              {/* Date and slot */}
              <fieldset className="mt-8">
                <legend className="mb-3 flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Choose a date
                </legend>
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {slots.map((day) => {
                    const selected = form.date === day.date;
                    const hasAvailability = day.slots.some((s) => s.available);
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => {
                          set("date", day.date);
                          set("slot", "");
                        }}
                        disabled={!hasAvailability}
                        aria-pressed={selected}
                        className={cn(
                          "flex min-w-[5.25rem] shrink-0 flex-col items-center gap-0.5 rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors duration-150",
                          selected
                            ? "border-brand-600 bg-brand-700 text-white"
                            : hasAvailability
                              ? "border-line-strong bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50/50"
                              : "cursor-not-allowed border-line bg-canvas-2 text-ink-300",
                        )}
                      >
                        <span className="text-[0.6875rem] font-semibold uppercase tracking-wide opacity-80">
                          {day.label.split(",")[0]}
                        </span>
                        <span className="font-heading text-[0.9375rem] font-bold">
                          {day.label.split(",")[1]?.trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.date ? (
                  <p className="mt-1.5 text-[0.8125rem] font-medium text-danger-600" role="alert">
                    {errors.date}
                  </p>
                ) : null}
              </fieldset>

              {form.date ? (
                <fieldset className="mt-6">
                  <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                    Choose a time slot
                  </legend>
                  {availableSlots.length ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                      {daySlots.flatMap((d) => d.slots).map((slot) => {
                        const selected = form.slot === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => set("slot", slot.time)}
                            aria-pressed={selected}
                            className={cn(
                              "h-10 rounded-[var(--radius-sm)] border text-[0.8125rem] font-semibold transition-colors duration-150",
                              selected
                                ? "border-brand-600 bg-brand-700 text-white"
                                : slot.available
                                  ? "border-line-strong bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50/50"
                                  : "cursor-not-allowed border-line bg-canvas-2 text-ink-300 line-through",
                            )}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-[var(--radius-sm)] border border-line bg-canvas-2 px-4 py-3 text-[0.875rem] text-ink-500">
                      No slots are open on this date. Please choose another day.
                    </p>
                  )}
                  {errors.slot ? (
                    <p className="mt-1.5 text-[0.8125rem] font-medium text-danger-600" role="alert">
                      {errors.slot}
                    </p>
                  ) : null}
                </fieldset>
              ) : null}

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button variant="ghost" size="lg" onClick={goBack}>
                  <ArrowLeft className="size-[1.125rem]" aria-hidden="true" />
                  Back
                </Button>
                <Button size="lg" onClick={goNext} className="sm:min-w-40">
                  Continue
                  <ArrowRight className="size-[1.125rem]" aria-hidden="true" />
                </Button>
              </div>
            </section>
          ) : null}

          {/* ---------------- Step 3: confirm ---------------- */}
          {step === 2 ? (
            <section aria-labelledby="step-confirm">
              <h2
                id="step-confirm"
                className="font-heading text-[1.25rem] font-bold text-ink-900"
              >
                Confirm and pay
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-ink-500">
                Check the details below. You can go back to change anything.
              </p>

              {/* Summary */}
              <dl className="mt-6 divide-y divide-line rounded-[var(--radius-md)] border border-line">
                <SummaryRow label="Service" value={service.name} />
                {selectedPackage ? (
                  <SummaryRow label="Package" value={selectedPackage.name} />
                ) : null}
                {Object.entries(form.addonQuantities).filter(([, q]) => q > 0).length ? (
                  <SummaryRow
                    label="Add-ons"
                    value={service.addons
                      .filter((a) => (form.addonQuantities[a.id] ?? 0) > 0)
                      .map((a) => `${a.name} ×${form.addonQuantities[a.id]}`)
                      .join(", ")}
                  />
                ) : null}
                <SummaryRow
                  label="Address"
                  value={`${form.line1}${form.areaName ? `, ${form.areaName}` : ""}, ${form.city} ${form.pinCode}`}
                />
                <SummaryRow label="Date" value={form.date} />
                <SummaryRow label="Time slot" value={form.slot} />
                <SummaryRow label="Contact" value={`${form.contactName} · ${form.contactPhone}`} />
              </dl>

              {/* Notes */}
              <div className="mt-6">
                <Field
                  label="Anything the professional should know?"
                  htmlFor="notes"
                  hint="Optional. For example, a gate code or where the equipment is kept."
                >
                  <Input
                    id="notes"
                    value={form.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    placeholder="Optional note for the professional"
                  />
                </Field>
              </div>

              {/* Coupon */}
              <div className="mt-6">
                <Field label="Coupon code" htmlFor="coupon">
                  <div className="flex gap-2">
                    <Input
                      id="coupon"
                      value={form.couponCode}
                      onChange={(e) => set("couponCode", e.target.value.toUpperCase())}
                      placeholder="NIVAAS100"
                      className="uppercase"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={async () => {
                        if (!form.couponCode.trim()) return;
                        try {
                          const res = await fetch("/api/coupons/validate", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              code: form.couponCode,
                              subtotalMinor: grossMinor,
                            }),
                          });
                          const data = await res.json();
                          setCouponResult({
                            applied: data.valid,
                            message:
                              data.message ??
                              (data.valid
                                ? "Coupon applied."
                                : "That coupon is not valid."),
                            discountMinor: data.discountMinor ?? 0,
                          });
                          toast({
                            title: data.valid ? "Coupon applied" : "Coupon not applied",
                            description:
                              data.message ??
                              (data.valid
                                ? `You saved ${Math.round((data.discountMinor ?? 0) / 100)}.`
                                : "Check the code and try again."),
                            tone: data.valid ? "success" : "error",
                          });
                        } catch {
                          toast({
                            title: "Could not validate the coupon",
                            description: "Please try again.",
                            tone: "error",
                          });
                        }
                      }}
                    >
                      <Tag className="size-4" aria-hidden="true" />
                      Apply
                    </Button>
                  </div>
                </Field>
                {couponResult ? (
                  <p
                    className={cn(
                      "mt-2 text-[0.8125rem] font-medium",
                      couponResult.applied ? "text-success-600" : "text-danger-600",
                    )}
                    role="status"
                  >
                    {couponResult.message}
                  </p>
                ) : null}
              </div>

              {/* Payment method */}
              <fieldset className="mt-6">
                <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Payment method
                </legend>
                <div className="space-y-2.5">
                  {onlinePaymentEnabled ? (
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors duration-150",
                        form.paymentMethod === "online"
                          ? "border-brand-500 bg-brand-50/50"
                          : "border-line hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={form.paymentMethod === "online"}
                        onChange={() => set("paymentMethod", "online")}
                        className="mt-1 size-4 shrink-0 accent-brand-700"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-heading text-[0.9375rem] font-bold text-ink-900">
                          <CreditCard className="size-4 text-brand-600" strokeWidth={1.9} aria-hidden="true" />
                          Pay online
                        </span>
                        <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ink-500">
                          UPI, cards and net banking through a secure checkout.
                          You will be redirected to complete the payment.
                        </span>
                      </span>
                    </label>
                  ) : null}

                  {cashAfterServiceEnabled ? (
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors duration-150",
                        form.paymentMethod === "cash_after_service"
                          ? "border-brand-500 bg-brand-50/50"
                          : "border-line hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={form.paymentMethod === "cash_after_service"}
                        onChange={() => set("paymentMethod", "cash_after_service")}
                        className="mt-1 size-4 shrink-0 accent-brand-700"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-heading text-[0.9375rem] font-bold text-ink-900">
                          <Wallet className="size-4 text-brand-600" strokeWidth={1.9} aria-hidden="true" />
                          Cash after service
                        </span>
                        <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ink-500">
                          Pay the professional in cash once the work is finished.
                          You will receive a receipt by email.
                        </span>
                      </span>
                    </label>
                  ) : null}
                </div>
              </fieldset>

              {!authenticatedCustomerId ? (
                <div className="mt-6 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-info-50 bg-info-50 p-3.5">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-info-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <p className="text-[0.8125rem] leading-relaxed text-info-600">
                    You are not signed in. We will create your account using this
                    mobile number so you can track the booking.{" "}
                    <Link href="/login" className="font-semibold underline">
                      Sign in first
                    </Link>{" "}
                    if you already have an account.
                  </p>
                </div>
              ) : null}

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button variant="ghost" size="lg" onClick={goBack}>
                  <ArrowLeft className="size-[1.125rem]" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  size="lg"
                  onClick={submitBooking}
                  isLoading={submitting}
                  loadingLabel="Creating booking"
                  className="sm:min-w-48"
                >
                  Confirm booking · {formatINR(totalMinor)}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {/* ---------------- Sticky summary ---------------- */}
      <aside className="lg:sticky lg:top-28 lg:h-fit">
        <div className="rounded-[var(--radius-lg)] border border-line bg-canvas-2 p-5">
          <h2 className="font-heading text-[0.9375rem] font-bold text-ink-900">
            Order summary
          </h2>

          <dl className="mt-4 space-y-2.5 text-[0.875rem]">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">
                {selectedPackage?.name ?? "Service"}
              </dt>
              <dd className="shrink-0 font-medium text-ink-900 tabular">
                {formatINR(subtotalMinor)}
              </dd>
            </div>
            {addonsTotal > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">Add-ons</dt>
                <dd className="shrink-0 font-medium text-ink-900 tabular">
                  {formatINR(addonsTotal)}
                </dd>
              </div>
            ) : null}
            {discountMinor > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">Coupon discount</dt>
                <dd className="shrink-0 font-medium text-success-600 tabular">
                  &minus;{formatINR(discountMinor)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">GST ({taxPercent}%)</dt>
              <dd className="shrink-0 font-medium text-ink-900 tabular">
                {formatINR(taxMinor)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-2.5">
              <dt className="font-semibold text-ink-900">Total</dt>
              <dd className="shrink-0 font-heading text-[1.125rem] font-bold text-ink-900 tabular">
                {formatINR(totalMinor)}
              </dd>
            </div>
          </dl>

          <ul className="mt-5 space-y-2 border-t border-line pt-4">
            <li className="flex items-start gap-2 text-[0.75rem] leading-relaxed text-ink-500">
              <ShieldCheck
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              The amount is confirmed before work begins.
            </li>
            <li className="flex items-start gap-2 text-[0.75rem] leading-relaxed text-ink-500">
              <MapPin
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              We never ask for your GPS location.
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 p-3.5">
      <dt className="shrink-0 text-[0.8125rem] text-ink-500">{label}</dt>
      <dd className="text-right text-[0.875rem] font-medium text-ink-900">
        {value}
      </dd>
    </div>
  );
}
