import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { serviceLocations } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateLocationSchema = z.object({
  city: z.string().trim().min(2).max(120).optional(),
  state: z.string().trim().min(2).max(120).optional(),
  displayOrder: z.coerce.number().int().min(0).max(500).optional(),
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
    const parsed = updateLocationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid city update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(serviceLocations)
      .set({
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.state !== undefined ? { state: d.state } : {}),
        ...(d.displayOrder !== undefined ? { displayOrder: d.displayOrder } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(serviceLocations.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "City not found." }, { status: 404 });
    }

    return NextResponse.json({ location: updated });
  } catch (error) {
    console.error("Update location error:", error);
    return NextResponse.json(
      { error: "Unable to update city." },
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
      .delete(serviceLocations)
      .where(eq(serviceLocations.id, id))
      .returning({ id: serviceLocations.id });

    if (!deleted) {
      return NextResponse.json({ error: "City not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const pgCode =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (pgCode === "23503") {
      return NextResponse.json(
        {
          error:
            "This city has existing bookings or professionals. Edit it and uncheck Active instead.",
        },
        { status: 409 },
      );
    }
    console.error("Delete location error:", error);
    return NextResponse.json(
      { error: "Unable to delete city." },
      { status: 500 },
    );
  }
}
