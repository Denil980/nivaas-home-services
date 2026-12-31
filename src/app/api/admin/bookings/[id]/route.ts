import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, bookings, bookingStatusHistory } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";
import { validateTransition } from "@/lib/booking-machine";
import type { BookingStatus, UserRole } from "@/lib/types";
import { getProfileById } from "@/server/services-repo";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["confirm", "reject"]),
  reason: z.string().trim().max(500).optional(),
});

const ADMIN_ROLES = new Set(["super_admin", "admin", "operations", "support"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getCurrentSession();
    if (!session?.userId) {
      return NextResponse.json(
        { error: "Please sign in as an administrator." },
        { status: 401 },
      );
    }

    const actor = await getProfileById(session.userId);
    if (!actor || !ADMIN_ROLES.has(actor.role)) {
      return NextResponse.json(
        { error: "You do not have permission to manage bookings." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request body." },
        { status: 400 },
      );
    }

    const { action, reason } = parsed.data;
    if (action === "reject" && (!reason || reason.length < 3)) {
      return NextResponse.json(
        { error: "Please provide a reason for rejecting this booking." },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Booking not found." },
        { status: 404 },
      );
    }

    const targetStatus: BookingStatus =
      action === "confirm" ? "confirmed" : "cancelled";

    const check = validateTransition(
      existing.status as BookingStatus,
      targetStatus,
      actor.role as UserRole,
    );
    if (!check.allowed) {
      return NextResponse.json(
        { error: check.reason ?? "This booking cannot be updated." },
        { status: 409 },
      );
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(bookings)
        .set({
          status: targetStatus,
          updatedAt: new Date(),
          ...(action === "reject"
            ? {
                cancellationReason: reason,
                cancelledBy: actor.role,
              }
            : {}),
        })
        .where(eq(bookings.id, existing.id))
        .returning();

      await tx.insert(bookingStatusHistory).values({
        bookingId: existing.id,
        fromStatus: existing.status as BookingStatus,
        toStatus: targetStatus,
        actorId: actor.id,
        actorRole: actor.role,
        note: action === "confirm" ? "Confirmed by admin" : reason,
      });

      await tx.insert(auditLogs).values({
        actorId: actor.id,
        actorRole: actor.role,
        entityType: "booking",
        entityId: existing.id,
        action: action === "confirm" ? "booking.confirmed" : "booking.rejected",
        metadata: {
          reference: existing.reference,
          fromStatus: existing.status,
          toStatus: targetStatus,
          reason: reason ?? null,
        },
      });

      return row;
    });

    return NextResponse.json({ booking: updated });
  } catch (error) {
    console.error("Admin booking update error:", error);
    return NextResponse.json(
      { error: "Unable to update booking right now." },
      { status: 500 },
    );
  }
}
