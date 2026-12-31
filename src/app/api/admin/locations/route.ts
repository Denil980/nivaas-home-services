import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { serviceLocations } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createLocationSchema = z.object({
  city: z.string().trim().min(2, "City name is required.").max(120),
  state: z.string().trim().min(2, "State is required.").max(120),
  displayOrder: z.coerce.number().int().min(0).max(500).default(0),
  isActive: z.boolean().default(true),
});

function toSlug(city: string, state: string) {
  return `${city}-${state}`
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
    const parsed = createLocationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid city details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(serviceLocations)
      .values({
        city: d.city,
        state: d.state,
        slug: toSlug(d.city, d.state),
        displayOrder: d.displayOrder,
        isActive: d.isActive,
      })
      .returning();

    return NextResponse.json({ location: created }, { status: 201 });
  } catch (error) {
    console.error("Create location error:", error);
    return NextResponse.json(
      { error: "Unable to add city (it may already exist)." },
      { status: 500 },
    );
  }
}
