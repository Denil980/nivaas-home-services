import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { customers, profiles, userRoles } from "@/db/schema";
import {
  createSessionToken,
  getRedirectForRole,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const googleSchema = z.object({
  email: z.string().trim().email("Enter a valid Google / Gmail address."),
  fullName: z.string().trim().min(2).max(160).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = googleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Google account." },
        { status: 400 },
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const derivedName =
      parsed.data.fullName?.trim() ||
      normalizedEmail.split("@")[0].replace(/[._-]+/g, " ");

    let [profile] = await db
      .select()
      .from(profiles)
      .where(sql`lower(${profiles.email}) = ${normalizedEmail}`)
      .limit(1);

    if (!profile) {
      const [created] = await db
        .insert(profiles)
        .values({
          email: normalizedEmail,
          fullName: derivedName,
          role: "customer",
          isActive: true,
          emailVerified: true,
        })
        .returning();

      await db
        .insert(userRoles)
        .values({ userId: created.id, role: "customer" });

      await db.insert(customers).values({
        profileId: created.id,
        referralCode: `NV${created.id.slice(0, 6).toUpperCase()}`,
      });

      profile = created;
    } else {
      if (["admin", "super_admin", "operations", "support"].includes(profile.role)) {
        return NextResponse.json(
          {
            error:
              "Admin accounts cannot sign in from the customer login page. Please use the Admin Console Login (/admin-login).",
          },
          { status: 403 },
        );
      }
      if (!profile.isActive) {
        return NextResponse.json(
          { error: "This account is currently inactive." },
          { status: 403 },
        );
      }
      await db
        .update(profiles)
        .set({ lastLoginAt: new Date(), emailVerified: true })
        .where(eq(profiles.id, profile.id));
    }

    const token = createSessionToken({
      userId: profile.id,
      email: profile.email,
      phone: profile.phone,
      fullName: profile.fullName,
      role: profile.role,
    });

    const response = NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        phone: profile.phone,
        fullName: profile.fullName,
        role: profile.role,
      },
      redirectTo: getRedirectForRole(profile.role),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error) {
    console.error("Google sign-in error:", error);
    return NextResponse.json(
      { error: "Unable to sign in with Google right now." },
      { status: 500 },
    );
  }
}
