import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { services } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateServiceSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  categoryId: z.string().uuid().optional(),
  pricingModel: z.enum(["fixed", "starting_from", "inspection", "quotation"]).optional(),
  basePriceMinor: z.coerce.number().int().min(0).optional(),
  maxPriceMinor: z.coerce.number().int().min(0).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(15).max(1440).optional(),
  shortDescription: z.string().trim().max(320).nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  inclusions: z.array(z.string().trim().min(1)).optional(),
  exclusions: z.array(z.string().trim().min(1)).optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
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
    const parsed = updateServiceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid service update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(services)
      .set({
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
        ...(d.pricingModel !== undefined ? { pricingModel: d.pricingModel } : {}),
        ...(d.basePriceMinor !== undefined ? { basePriceMinor: d.basePriceMinor } : {}),
        ...(d.maxPriceMinor !== undefined ? { maxPriceMinor: d.maxPriceMinor } : {}),
        ...(d.durationMinutes !== undefined ? { durationMinutes: d.durationMinutes } : {}),
        ...(d.shortDescription !== undefined ? { shortDescription: d.shortDescription || null } : {}),
        ...(d.description !== undefined ? { description: d.description || null } : {}),
        ...(d.inclusions !== undefined ? { inclusions: d.inclusions } : {}),
        ...(d.exclusions !== undefined ? { exclusions: d.exclusions } : {}),
        ...(d.imageUrl !== undefined ? { imageUrl: d.imageUrl || null } : {}),
        ...(d.isActive !== undefined
          ? { isActive: d.isActive, status: d.isActive ? "published" : "draft" }
          : {}),
        ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        updatedAt: new Date(),
      })
      .where(eq(services.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    return NextResponse.json({ service: updated });
  } catch (error) {
    console.error("Update service error:", error);
    return NextResponse.json(
      { error: "Unable to update service." },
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
      .delete(services)
      .where(eq(services.id, id))
      .returning({ id: services.id, name: services.name });

    if (!deleted) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    const pgCode =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (pgCode === "23503") {
      return NextResponse.json(
        {
          error:
            "This service has existing bookings or reviews and cannot be deleted. Edit it and uncheck Active to hide it instead.",
        },
        { status: 409 },
      );
    }
    console.error("Delete service error:", error);
    return NextResponse.json(
      { error: "Unable to delete service." },
      { status: 500 },
    );
  }
}
