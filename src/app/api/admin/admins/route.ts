import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, profiles, userRoles } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(160),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  role: z.enum(["admin", "operations", "support", "super_admin"]).default("admin"),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only a Super Admin can add or grant admin access." },
      { status: 403 },
    );
  }

  try {
    const raw = await request.json();
    const parsed = createAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid admin details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const normalizedEmail = d.email.toLowerCase();
    const normalizedPhone = d.phone
      ? d.phone.startsWith("+")
        ? d.phone
        : `+91${d.phone.replace(/^0+/, "")}`
      : null;

    let [existing] = await db
      .select()
      .from(profiles)
      .where(sql`lower(${profiles.email}) = ${normalizedEmail}`)
      .limit(1);

    if (!existing && normalizedPhone) {
      [existing] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.phone, normalizedPhone))
        .limit(1);
    }

    if (existing) {
      const [updated] = await db
        .update(profiles)
        .set({
          fullName: d.fullName || existing.fullName,
          ...(!existing.email ? { email: normalizedEmail } : {}),
          ...(!existing.phone && normalizedPhone ? { phone: normalizedPhone } : {}),
          role: d.role,
          isActive: true,
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, existing.id))
        .returning();

      await db
        .insert(userRoles)
        .values({ userId: existing.id, role: d.role })
        .onConflictDoNothing();

      await db.insert(auditLogs).values({
        actorId: session.userId,
        actorRole: session.role,
        action: "admin.grant_access",
        entityType: "profile",
        entityId: existing.id,
        metadata: { previousRole: existing.role, newRole: d.role },
      });

      return NextResponse.json({
        admin: updated,
        promoted: true,
        message: `${updated.fullName} has been granted ${d.role} access.`,
      });
    }

    const [created] = await db
      .insert(profiles)
      .values({
        fullName: d.fullName,
        email: normalizedEmail,
        phone: normalizedPhone,
        role: d.role,
        isActive: true,
        emailVerified: true,
      })
      .returning();

    await db
      .insert(userRoles)
      .values({ userId: created.id, role: d.role })
      .onConflictDoNothing();

    await db.insert(auditLogs).values({
      actorId: session.userId,
      actorRole: session.role,
      action: "admin.create",
      entityType: "profile",
      entityId: created.id,
      metadata: { role: d.role, email: normalizedEmail },
    });

    return NextResponse.json(
      {
        admin: created,
        promoted: false,
        message: `${created.fullName} added as ${d.role}.`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create admin error:", error);
    return NextResponse.json(
      { error: "Unable to add admin right now." },
      { status: 500 },
    );
  }
}
