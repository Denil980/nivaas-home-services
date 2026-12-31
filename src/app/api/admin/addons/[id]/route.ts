import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { serviceAddons } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateAddonSchema = z.object({
  serviceId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  priceMinor: z.coerce.number().int().min(0).optional(),
  durationMinutes: z.coerce.number().int().min(0).max(600).optional(),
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
    const parsed = updateAddonSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid add-on update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(serviceAddons)
      .set({
        ...(d.serviceId !== undefined ? { serviceId: d.serviceId } : {}),
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.description !== undefined ? { description: d.description || null } : {}),
        ...(d.priceMinor !== undefined ? { priceMinor: d.priceMinor } : {}),
        ...(d.durationMinutes !== undefined ? { durationMinutes: d.durationMinutes } : {}),
        ...(d.displayOrder !== undefined ? { displayOrder: d.displayOrder } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(serviceAddons.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Add-on not found." }, { status: 404 });
    }

    return NextResponse.json({ addon: updated });
  } catch (error) {
    console.error("Update add-on error:", error);
    return NextResponse.json(
      { error: "Unable to update service add-on." },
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
      .delete(serviceAddons)
      .where(eq(serviceAddons.id, id))
      .returning({ id: serviceAddons.id });

    if (!deleted) {
      return NextResponse.json({ error: "Add-on not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete add-on error:", error);
    return NextResponse.json(
      { error: "Unable to delete service add-on." },
      { status: 500 },
    );
  }
}
