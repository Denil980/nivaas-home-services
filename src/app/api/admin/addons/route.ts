import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { serviceAddons } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createAddonSchema = z.object({
  serviceId: z.string().uuid("Select a service."),
  name: z.string().trim().min(2, "Add-on name is required.").max(140),
  description: z.string().trim().max(1000).optional(),
  priceMinor: z.coerce.number().int().min(0),
  durationMinutes: z.coerce.number().int().min(0).max(600).default(0),
  displayOrder: z.coerce.number().int().min(0).max(500).default(0),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createAddonSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid add-on details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(serviceAddons)
      .values({
        serviceId: d.serviceId,
        name: d.name,
        description: d.description || null,
        priceMinor: d.priceMinor,
        durationMinutes: d.durationMinutes,
        displayOrder: d.displayOrder,
        isActive: d.isActive,
      })
      .returning();

    return NextResponse.json({ addon: created }, { status: 201 });
  } catch (error) {
    console.error("Create add-on error:", error);
    return NextResponse.json(
      { error: "Unable to create service add-on." },
      { status: 500 },
    );
  }
}
