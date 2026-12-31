import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bookingSlots } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createSlotsSchema = z.object({
  locationId: z.string().uuid("Select a city."),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid start date."),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid end date.").optional(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1, "Select at least one day."),
  slotTimes: z
    .array(z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format (e.g. 09:00)."))
    .min(1, "Provide at least one time slot."),
  capacity: z.coerce.number().int().min(1).max(100).default(4),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createSlotsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid slot configuration." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const start = new Date(`${d.startDate}T00:00:00Z`);
    const end = new Date(`${d.endDate ?? d.startDate}T00:00:00Z`);
    if (end < start) {
      return NextResponse.json(
        { error: "End date must be on or after start date." },
        { status: 400 },
      );
    }

    const allowedDays = new Set(d.daysOfWeek);
    const values: {
      locationId: string;
      slotDate: string;
      slotTime: string;
      capacity: number;
      isActive: boolean;
    }[] = [];

    for (
      let cursor = new Date(start), count = 0;
      cursor <= end && count < 90;
      cursor.setUTCDate(cursor.getUTCDate() + 1), count += 1
    ) {
      if (!allowedDays.has(cursor.getUTCDay())) continue;
      const dateStr = cursor.toISOString().slice(0, 10);
      for (const time of d.slotTimes) {
        values.push({
          locationId: d.locationId,
          slotDate: dateStr,
          slotTime: time,
          capacity: d.capacity,
          isActive: d.isActive,
        });
      }
    }

    if (values.length === 0) {
      return NextResponse.json(
        { error: "No dates in the selected range matched the chosen days." },
        { status: 400 },
      );
    }

    await db
      .insert(bookingSlots)
      .values(values)
      .onConflictDoNothing({
        target: [bookingSlots.locationId, bookingSlots.slotDate, bookingSlots.slotTime],
      });

    return NextResponse.json(
      {
        createdCount: values.length,
        message: `Configured ${values.length} booking slot(s).`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create booking slots error:", error);
    return NextResponse.json(
      { error: "Unable to create booking slots." },
      { status: 500 },
    );
  }
}
