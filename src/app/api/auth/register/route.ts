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
import { hashPassword } from "@/lib/password";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(160),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid mobile number (10-15 digits).")
    .optional()
    .or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    if (!d.email && !d.phone) {
      return NextResponse.json(
        { error: "Provide at least an email address or a mobile number." },
        { status: 400 },
      );
    }

    const normalizedEmail = d.email ? d.email.toLowerCase() : null;
    const normalizedPhone = d.phone
      ? d.phone.startsWith("+")
        ? d.phone
        : `+91${d.phone.replace(/^0+/, "")}`
      : null;

    const conditions = [];
    if (normalizedEmail) {
      conditions.push(sql`lower(${profiles.email}) = ${normalizedEmail}`);
    }
    if (normalizedPhone) {
      conditions.push(eq(profiles.phone, normalizedPhone));
    }

    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(conditions.length > 1 ? or(...conditions) : conditions[0])
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists. Please sign in." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(profiles)
      .values({
        fullName: d.fullName,
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash: hashPassword(d.password),
        role: "customer",
        isActive: true,
        emailVerified: Boolean(normalizedEmail),
        phoneVerified: Boolean(normalizedPhone),
      })
      .returning();

    await db
      .insert(userRoles)
      .values({ userId: created.id, role: "customer" });

    await db.insert(customers).values({
      profileId: created.id,
      referralCode: `NV${created.id.slice(0, 6).toUpperCase()}`,
    });

    const token = createSessionToken({
      userId: created.id,
      email: created.email,
      phone: created.phone,
      fullName: created.fullName,
      role: created.role,
    });

    const response = NextResponse.json(
      {
        user: {
          id: created.id,
          email: created.email,
          phone: created.phone,
          fullName: created.fullName,
          role: created.role,
        },
        redirectTo: getRedirectForRole(created.role),
      },
      { status: 201 },
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 },
    );
  }
}
