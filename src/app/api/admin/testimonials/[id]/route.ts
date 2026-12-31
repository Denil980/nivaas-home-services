import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateTestimonialSchema = z.object({
  customerName: z.string().trim().min(2).max(160).optional(),
  cityOrService: z.string().trim().max(160).nullable().optional(),
  quote: z.string().trim().min(5).max(2000).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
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
    const parsed = updateTestimonialSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid testimonial update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(testimonials)
      .set({
        ...(d.customerName !== undefined ? { customerName: d.customerName } : {}),
        ...(d.cityOrService !== undefined
          ? { cityOrService: d.cityOrService || null }
          : {}),
        ...(d.quote !== undefined ? { quote: d.quote } : {}),
        ...(d.rating !== undefined ? { rating: d.rating } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        updatedAt: new Date(),
      })
      .where(eq(testimonials.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Testimonial not found." }, { status: 404 });
    }

    return NextResponse.json({ testimonial: updated });
  } catch (error) {
    console.error("Update testimonial error:", error);
    return NextResponse.json(
      { error: "Unable to update testimonial." },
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
      .delete(testimonials)
      .where(eq(testimonials.id, id))
      .returning({ id: testimonials.id, customerName: testimonials.customerName });

    if (!deleted) {
      return NextResponse.json({ error: "Testimonial not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Delete testimonial error:", error);
    return NextResponse.json(
      { error: "Unable to delete testimonial." },
      { status: 500 },
    );
  }
}
