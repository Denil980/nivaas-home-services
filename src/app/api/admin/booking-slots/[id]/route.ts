import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bookingSlots } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateSlotSchema = z.object({
  slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  capacity: z.coerce.number().int().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const raw = await request.json();
    const parsed = updateSlotSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid slot update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(bookingSlots)
      .set({
        ...(d.slotDate !== undefined ? { slotDate: d.slotDate } : {}),
        ...(d.slotTime !== undefined ? { slotTime: d.slotTime } : {}),
        ...(d.capacity !== undefined ? { capacity: d.capacity } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      })
      .where(eq(bookingSlots.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Slot not found." }, { status: 404 });
    }

    return NextResponse.json({ slot: updated });
  } catch (error) {
    console.error("Update booking slot error:", error);
    return NextResponse.json(
      { error: "Unable to update booking slot." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const [deleted] = await db
      .delete(bookingSlots)
      .where(eq(bookingSlots.id, id))
      .returning({ id: bookingSlots.id });

    if (!deleted) {
      return NextResponse.json({ error: "Slot not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete booking slot error:", error);
    return NextResponse.json(
      { error: "Unable to delete booking slot." },
      { status: 500 },
    );
  }
}
