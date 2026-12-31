import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { services } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createServiceSchema = z.object({
  name: z.string().trim().min(2, "Service name is required.").max(160),
  slug: z.string().trim().max(160).optional(),
  categoryId: z.string().uuid("Select a category."),
  pricingModel: z.enum(["fixed", "starting_from", "inspection", "quotation"]),
  basePriceMinor: z.coerce.number().int().min(0),
  maxPriceMinor: z.coerce.number().int().min(0).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  shortDescription: z.string().trim().max(320).optional(),
  description: z.string().trim().max(4000).optional(),
  inclusions: z.array(z.string().trim().min(1)).optional(),
  exclusions: z.array(z.string().trim().min(1)).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createServiceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid service details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const baseSlug = d.slug ? toSlug(d.slug) : toSlug(d.name);
    const slug = `${baseSlug || "service"}-${Date.now().toString(36).slice(-4)}`;

    const [created] = await db
      .insert(services)
      .values({
        name: d.name,
        slug,
        categoryId: d.categoryId,
        pricingModel: d.pricingModel,
        basePriceMinor: d.basePriceMinor,
        maxPriceMinor: d.maxPriceMinor ?? null,
        durationMinutes: d.durationMinutes,
        shortDescription: d.shortDescription || null,
        description: d.description || null,
        inclusions: d.inclusions ?? [],
        exclusions: d.exclusions ?? [],
        imageUrl: d.imageUrl || "/images/services/photo-1581578731548-c64695cc6952.jpg",
        isActive: d.isActive,
        isFeatured: d.isFeatured,
        status: d.isActive ? "published" : "draft",
      })
      .returning();

    return NextResponse.json({ service: created }, { status: 201 });
  } catch (error) {
    console.error("Create service error:", error);
    return NextResponse.json(
      { error: "Unable to create service." },
      { status: 500 },
    );
  }
}
