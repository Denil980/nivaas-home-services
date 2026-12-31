import type { BookingStatus, UserRole } from "@/lib/types";

/**
 * Booking lifecycle state machine.
 *
 * Transitions are validated server-side before any write occurs. The map below
 * is the single source of truth shared by API handlers and the UI so that the
 * progress timeline always reflects the real permitted path.
 */
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["assigned", "cancelled"],
  assigned: ["on_the_way", "confirmed", "cancelled"],
  on_the_way: ["arrived", "cancelled"],
  arrived: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending_confirmation: "Awaiting confirmation",
  confirmed: "Confirmed",
  assigned: "Professional assigned",
  on_the_way: "On the way",
  arrived: "Arrived",
  in_progress: "Service in progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const BOOKING_STATUS_DESCRIPTIONS: Record<BookingStatus, string> = {
  pending_confirmation: "We have received your booking and are confirming the slot.",
  confirmed: "Your slot is confirmed. A professional will be assigned shortly.",
  assigned: "A verified professional has been assigned to your booking.",
  on_the_way: "Your professional is travelling to the service address.",
  arrived: "Your professional has arrived and is starting the work.",
  in_progress: "The service is currently being carried out.",
  completed: "The service is complete. Payment and review are now available.",
  cancelled: "This booking has been cancelled.",
};

/** Statuses where the customer is still expecting work to happen. */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "pending_confirmation",
  "confirmed",
  "assigned",
  "on_the_way",
  "arrived",
  "in_progress",
];

export const TERMINAL_BOOKING_STATUSES: BookingStatus[] = ["completed", "cancelled"];

export function canTransition(from: BookingStatus, to: BookingStatus) {
  return BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Roles permitted to move a booking into a given status. */
export function canRoleTransition(role: UserRole, to: BookingStatus) {
  if (role === "super_admin" || role === "admin" || role === "operations") {
    return true;
  }
  if (role === "professional") {
    return ["on_the_way", "arrived", "in_progress", "completed"].includes(to);
  }
  if (role === "customer") {
    return to === "cancelled";
  }
  return false;
}

export function isActiveBooking(status: BookingStatus) {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

export function isTerminalBooking(status: BookingStatus) {
  return TERMINAL_BOOKING_STATUSES.includes(status);
}

export interface TransitionCheck {
  allowed: boolean;
  reason?: string;
}

export function validateTransition(
  from: BookingStatus,
  to: BookingStatus,
  role: UserRole,
): TransitionCheck {
  if (from === to) {
    return { allowed: false, reason: "Booking is already in this status." };
  }
  if (!canTransition(from, to)) {
    return {
      allowed: false,
      reason: `A booking cannot move from "${BOOKING_STATUS_LABELS[from]}" to "${BOOKING_STATUS_LABELS[to]}".`,
    };
  }
  if (!canRoleTransition(role, to)) {
    return {
      allowed: false,
      reason: "Your role is not permitted to make this status change.",
    };
  }
  return { allowed: true };
}

/** Ordered milestone sequence used to render the customer-facing timeline. */
export const BOOKING_TIMELINE_STEPS: BookingStatus[] = [
  "pending_confirmation",
  "confirmed",
  "assigned",
  "on_the_way",
  "arrived",
  "in_progress",
  "completed",
];

export function timelineIndex(status: BookingStatus) {
  if (status === "cancelled") return -1;
  return BOOKING_TIMELINE_STEPS.indexOf(status);
}
