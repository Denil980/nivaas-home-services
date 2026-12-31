import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, profiles, userRoles } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const updateAdminSchema = z.object({
  role: z
    .enum(["admin", "operations", "support", "super_admin", "customer"])
    .optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only a Super Admin can modify admin access." },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;
    if (id === session.userId) {
      return NextResponse.json(
        { error: "You cannot modify or revoke your own Super Admin access." },
        { status: 400 },
      );
    }

    const raw = await request.json();
    const parsed = updateAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(profiles)
      .set({
        ...(d.role !== undefined ? { role: d.role } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Admin not found." }, { status: 404 });
    }

    if (d.role !== undefined) {
      await db
        .insert(userRoles)
        .values({ userId: updated.id, role: d.role })
        .onConflictDoNothing();
    }

    await db.insert(auditLogs).values({
      actorId: session.userId,
      actorRole: session.role,
      action: "admin.update",
      entityType: "profile",
      entityId: updated.id,
      metadata: d,
    });

    return NextResponse.json({ admin: updated });
  } catch (error) {
    console.error("Update admin error:", error);
    return NextResponse.json(
      { error: "Unable to update admin." },
      { status: 500 },
    );
  }
}
