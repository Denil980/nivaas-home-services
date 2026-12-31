import * as React from "react";
import {
  BadgeCheck,
  Ban,
  CircleDot,
  Clock3,
  CreditCard,
  Hourglass,
  MapPin,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { BookingStatus, PaymentStatus } from "@/lib/types";

/* --------------------------------------------------------------------------
   Booking status
   -------------------------------------------------------------------------- */

const bookingStatusConfig: Record<
  BookingStatus,
  { label: string; tone: "neutral" | "brand" | "info" | "warning" | "success" | "danger"; Icon: typeof Clock3 }
> = {
  pending_confirmation: {
    label: "Awaiting confirmation",
    tone: "warning",
    Icon: Hourglass,
  },
  confirmed: { label: "Confirmed", tone: "info", Icon: BadgeCheck },
  assigned: { label: "Professional assigned", tone: "brand", Icon: MapPin },
  on_the_way: { label: "On the way", tone: "brand", Icon: Truck },
  arrived: { label: "Arrived", tone: "brand", Icon: MapPin },
  in_progress: { label: "In progress", tone: "brand", Icon: Wrench },
  completed: { label: "Completed", tone: "success", Icon: BadgeCheck },
  cancelled: { label: "Cancelled", tone: "danger", Icon: Ban },
};

export function BookingStatusBadge({
  status,
  className,
}: {
  status: BookingStatus;
  className?: string;
}) {
  const cfg = bookingStatusConfig[status];
  const Icon = cfg.Icon;
  return (
    <Badge variant={cfg.tone} className={cn("whitespace-nowrap", className)}>
      <Icon className="size-3" strokeWidth={2} aria-hidden="true" />
      {cfg.label}
    </Badge>
  );
}

export function bookingStatusLabel(status: BookingStatus) {
  return bookingStatusConfig[status].label;
}

/* --------------------------------------------------------------------------
   Payment status
   -------------------------------------------------------------------------- */

const paymentStatusConfig: Record<
  PaymentStatus,
  { label: string; tone: "neutral" | "brand" | "info" | "warning" | "success" | "danger" }
> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  pending: { label: "Payment pending", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  failed: { label: "Payment failed", tone: "danger" },
  partially_refunded: { label: "Partially refunded", tone: "info" },
  refunded: { label: "Refunded", tone: "info" },
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const cfg = paymentStatusConfig[status];
  return (
    <Badge variant={cfg.tone} className={cn("whitespace-nowrap", className)}>
      <CreditCard className="size-3" strokeWidth={2} aria-hidden="true" />
      {cfg.label}
    </Badge>
  );
}

/* --------------------------------------------------------------------------
   Generic status dot
   -------------------------------------------------------------------------- */

export type DotTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

const dotToneClasses: Record<DotTone, string> = {
  neutral: "bg-ink-300",
  brand: "bg-brand-500",
  success: "bg-success-600",
  warning: "bg-warn-600",
  danger: "bg-danger-600",
  info: "bg-info-600",
};

export function StatusDot({
  tone = "neutral",
  pulse = false,
  className,
}: {
  tone?: DotTone;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        dotToneClasses[tone],
        pulse && "animate-pulse",
        className,
      )}
      aria-hidden="true"
    />
  );
}

export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[0.75rem] font-semibold text-brand-700",
        className,
      )}
    >
      <ShieldCheck className="size-3.5" strokeWidth={2} aria-hidden="true" />
      Verified purchase
    </span>
  );
}

export function LiveIndicator({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-brand-700",
        className,
      )}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
      </span>
      Live
    </span>
  );
}

export { CircleDot };
