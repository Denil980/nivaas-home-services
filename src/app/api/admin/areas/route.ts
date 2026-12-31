import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { serviceAreas } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createAreaSchema = z.object({
  locationId: z.string().uuid("Select a city."),
  name: z.string().trim().min(2, "Area name is required.").max(140),
  pinCodes: z.array(z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter valid 6-digit PIN codes.")).default([]),
  isServiceable: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createAreaSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid area details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(serviceAreas)
      .values({
        locationId: d.locationId,
        name: d.name,
        pinCodes: d.pinCodes,
        isServiceable: d.isServiceable,
      })
      .returning();

    return NextResponse.json({ area: created }, { status: 201 });
  } catch (error) {
    console.error("Create area error:", error);
    return NextResponse.json(
      { error: "Unable to add serviceable area." },
      { status: 500 },
    );
  }
}
