import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { homepageSections } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateSectionSchema = z.object({
  title: z.string().trim().max(200).nullable().optional(),
  subtitle: z.string().trim().max(400).nullable().optional(),
  body: z.string().trim().max(4000).nullable().optional(),
  ctaLabel: z.string().trim().max(60).nullable().optional(),
  ctaHref: z.string().trim().max(300).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(100).optional(),
  isEnabled: z.boolean().optional(),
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
    const parsed = updateSectionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid section update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(homepageSections)
      .set({
        ...(d.title !== undefined ? { title: d.title || null } : {}),
        ...(d.subtitle !== undefined ? { subtitle: d.subtitle || null } : {}),
        ...(d.body !== undefined ? { body: d.body || null } : {}),
        ...(d.ctaLabel !== undefined ? { ctaLabel: d.ctaLabel || null } : {}),
        ...(d.ctaHref !== undefined ? { ctaHref: d.ctaHref || null } : {}),
        ...(d.displayOrder !== undefined ? { displayOrder: d.displayOrder } : {}),
        ...(d.isEnabled !== undefined ? { isEnabled: d.isEnabled } : {}),
        updatedAt: new Date(),
      })
      .where(eq(homepageSections.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Section not found." }, { status: 404 });
    }

    return NextResponse.json({ section: updated });
  } catch (error) {
    console.error("Update homepage section error:", error);
    return NextResponse.json(
      { error: "Unable to update homepage section." },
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
      .delete(homepageSections)
      .where(eq(homepageSections.id, id))
      .returning({ id: homepageSections.id, sectionKey: homepageSections.sectionKey });

    if (!deleted) {
      return NextResponse.json({ error: "Section not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Delete homepage section error:", error);
    return NextResponse.json(
      { error: "Unable to delete homepage section." },
      { status: 500 },
    );
  }
}
