import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { homepageSections } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createSectionSchema = z.object({
  sectionKey: z
    .string()
    .trim()
    .min(2, "Section key is required.")
    .max(80)
    .regex(/^[a-z0-9_]+$/i, "Use letters, numbers, or underscores only."),
  title: z.string().trim().max(200).optional(),
  subtitle: z.string().trim().max(400).optional(),
  body: z.string().trim().max(4000).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaHref: z.string().trim().max(300).optional(),
  displayOrder: z.coerce.number().int().min(0).max(100).default(10),
  isEnabled: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createSectionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid section details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(homepageSections)
      .values({
        sectionKey: d.sectionKey.toLowerCase(),
        title: d.title || null,
        subtitle: d.subtitle || null,
        body: d.body || null,
        ctaLabel: d.ctaLabel || null,
        ctaHref: d.ctaHref || null,
        displayOrder: d.displayOrder,
        isEnabled: d.isEnabled,
      })
      .returning();

    return NextResponse.json({ section: created }, { status: 201 });
  } catch (error) {
    console.error("Create homepage section error:", error);
    return NextResponse.json(
      { error: "Unable to create section (key may already exist)." },
      { status: 500 },
    );
  }
}
