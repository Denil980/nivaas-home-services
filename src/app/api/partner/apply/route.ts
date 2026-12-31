import { NextResponse } from "next/server";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  professionalAreas,
  professionals,
  profiles,
  userRoles,
} from "@/db/schema";

const applySchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid mobile number (10-15 digits)."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  locationId: z.string().uuid("Select a city."),
  experienceYears: z.coerce.number().int().min(0).max(60),
  idDocumentType: z.string().trim().max(40).optional(),
  idNumber: z.string().trim().max(60).optional(),
  bio: z.string().trim().min(10, "Describe your skills and work experience.").max(1500),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = applySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid application data." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const normalizedPhone = data.phone.startsWith("+")
      ? data.phone
      : `+91${data.phone.replace(/^0+/, "")}`;
    const normalizedEmail = data.email ? data.email.toLowerCase() : null;

    let [profile] = await db
      .select()
      .from(profiles)
      .where(
        normalizedEmail
          ? or(
              eq(profiles.phone, normalizedPhone),
              sql`lower(${profiles.email}) = ${normalizedEmail}`,
            )
          : eq(profiles.phone, normalizedPhone),
      )
      .limit(1);

    if (!profile) {
      const [created] = await db
        .insert(profiles)
        .values({
          fullName: data.fullName,
          phone: normalizedPhone,
          email: normalizedEmail,
          role: "professional",
          isActive: true,
        })
        .returning();
      profile = created;

      await db
        .insert(userRoles)
        .values({ userId: profile.id, role: "professional" })
        .onConflictDoNothing();
    } else if (profile.role === "customer") {
      await db
        .update(profiles)
        .set({ role: "professional", fullName: data.fullName })
        .where(eq(profiles.id, profile.id));
    }

    const [existingPro] = await db
      .select()
      .from(professionals)
      .where(eq(professionals.profileId, profile.id))
      .limit(1);

    if (existingPro) {
      if (existingPro.status === "approved") {
        return NextResponse.json(
          { error: "An approved partner profile already exists for this contact." },
          { status: 409 },
        );
      }

      await db
        .update(professionals)
        .set({
          bio: data.bio,
          experienceYears: data.experienceYears,
          idDocumentType: data.idDocumentType || null,
          idNumber: data.idNumber || null,
          status: "pending_review",
          rejectionReason: null,
          updatedAt: new Date(),
        })
        .where(eq(professionals.id, existingPro.id));

      await db
        .insert(professionalAreas)
        .values({
          professionalId: existingPro.id,
          locationId: data.locationId,
        })
        .onConflictDoNothing();

      return NextResponse.json(
        {
          id: existingPro.id,
          status: "pending_review",
          message: "Application updated and submitted for review.",
        },
        { status: 200 },
      );
    }

    const [createdPro] = await db
      .insert(professionals)
      .values({
        profileId: profile.id,
        bio: data.bio,
        experienceYears: data.experienceYears,
        idDocumentType: data.idDocumentType || null,
        idNumber: data.idNumber || null,
        status: "pending_review",
      })
      .returning();

    await db
      .insert(professionalAreas)
      .values({
        professionalId: createdPro.id,
        locationId: data.locationId,
      })
      .onConflictDoNothing();

    return NextResponse.json(
      {
        id: createdPro.id,
        status: createdPro.status,
        message: "Application submitted! Our operations team will review it shortly.",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Partner apply error:", error);
    return NextResponse.json(
      { error: "Unable to submit application right now." },
      { status: 500 },
    );
  }
}
