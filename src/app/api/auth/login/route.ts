import { NextResponse } from "next/server";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { customers, profiles, userRoles } from "@/db/schema";
import {
  createSessionToken,
  getRedirectForRole,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/password";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number."),
  password: z.string().optional(),
  fullName: z.string().trim().min(2).max(160).optional(),
  portal: z.enum(["customer", "admin"]).optional().default("customer"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input." },
        { status: 400 },
      );
    }

    const { identifier, password, fullName, portal } = parsed.data;
    const isEmail = identifier.includes("@");
    const normalizedEmail = identifier.toLowerCase();

    let [profile] = await db
      .select()
      .from(profiles)
      .where(
        isEmail
          ? sql`lower(${profiles.email}) = ${normalizedEmail}`
          : or(
              eq(profiles.phone, identifier),
              eq(profiles.phone, `+91${identifier.replace(/^\+91/, "")}`),
            ),
      )
      .limit(1);

    if (!profile) {
      if (!fullName) {
        return NextResponse.json(
          {
            needsRegistration: true,
            error:
              "No account found for this email/phone. Switch to Create Account or enter your full name.",
          },
          { status: 404 },
        );
      }

      const [created] = await db
        .insert(profiles)
        .values({
          email: isEmail ? normalizedEmail : null,
          phone: isEmail ? null : identifier,
          fullName,
          role: "customer",
          isActive: true,
          emailVerified: isEmail,
          phoneVerified: !isEmail,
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
    } else if (profile.passwordHash) {
      if (!password) {
        return NextResponse.json(
          {
            requiresPassword: true,
            error: "Enter your password to sign in.",
          },
          { status: 401 },
        );
      }
      if (!verifyPassword(password, profile.passwordHash)) {
        return NextResponse.json(
          { error: "Incorrect password. Try again or use Reset password." },
          { status: 401 },
        );
      }
    }

    if (!profile.isActive) {
      return NextResponse.json(
        { error: "This account is currently inactive." },
        { status: 403 },
      );
    }

    if (portal === "customer" && ELEVATED_ROLES.has(profile.role)) {
      return NextResponse.json(
        {
          error:
            "Admin accounts cannot sign in from the customer login page. Please use the Admin Console Login (/admin-login).",
        },
        { status: 403 },
      );
    }

    if (portal === "admin" && !ELEVATED_ROLES.has(profile.role)) {
      return NextResponse.json(
        {
          error:
            "This account does not have Admin Console access. Please use an admin, operations, or support account.",
        },
        { status: 403 },
      );
    }

    await db
      .update(profiles)
      .set({ lastLoginAt: new Date() })
      .where(eq(profiles.id, profile.id));

    const token = createSessionToken({
      userId: profile.id,
      email: profile.email,
      phone: profile.phone,
      fullName: profile.fullName,
      role: profile.role,
    });

    const redirectTo = getRedirectForRole(profile.role);
    const response = NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        phone: profile.phone,
        fullName: profile.fullName,
        role: profile.role,
      },
      redirectTo,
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
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 },
    );
  }
}
