import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { serviceAreas } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateAreaSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  pinCodes: z
    .array(z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter valid 6-digit PIN codes."))
    .optional(),
  isServiceable: z.boolean().optional(),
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
    const parsed = updateAreaSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid area update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(serviceAreas)
      .set({
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.pinCodes !== undefined ? { pinCodes: d.pinCodes } : {}),
        ...(d.isServiceable !== undefined ? { isServiceable: d.isServiceable } : {}),
        updatedAt: new Date(),
      })
      .where(eq(serviceAreas.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Area not found." }, { status: 404 });
    }

    return NextResponse.json({ area: updated });
  } catch (error) {
    console.error("Update area error:", error);
    return NextResponse.json(
      { error: "Unable to update area." },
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
      .delete(serviceAreas)
      .where(eq(serviceAreas.id, id))
      .returning({ id: serviceAreas.id });

    if (!deleted) {
      return NextResponse.json({ error: "Area not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete area error:", error);
    return NextResponse.json(
      { error: "Unable to delete area." },
      { status: 500 },
    );
  }
}
