import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createTestimonialSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name is required.").max(160),
  cityOrService: z.string().trim().max(160).optional(),
  quote: z.string().trim().min(5, "Testimonial quote is required.").max(2000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createTestimonialSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid testimonial." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(testimonials)
      .values({
        customerName: d.customerName,
        cityOrService: d.cityOrService || null,
        quote: d.quote,
        rating: d.rating,
        status: d.status,
      })
      .returning();

    return NextResponse.json({ testimonial: created }, { status: 201 });
  } catch (error) {
    console.error("Create testimonial error:", error);
    return NextResponse.json(
      { error: "Unable to create testimonial." },
      { status: 500 },
    );
  }
}
