import { randomBytes, scryptSync } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import {
  createSessionToken,
  getCurrentSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters.").max(160).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.string().trim().email("Enter a valid email.").max(320).nullable().optional().or(z.literal("")),
  avatarUrl: z.string().max(1_500_000).nullable().optional(),
  newPassword: z.string().min(6, "Password must be at least 6 characters.").max(128).optional().or(z.literal("")),
  resetPassword: z.boolean().optional(),
});

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const normalizedPhone =
      d.phone === undefined
        ? undefined
        : d.phone
          ? d.phone.startsWith("+")
            ? d.phone
            : `+91${d.phone.replace(/^0+/, "")}`
          : null;
    const normalizedEmail =
      d.email === undefined
        ? undefined
        : d.email
          ? d.email.toLowerCase()
          : null;

    const passwordUpdate = d.resetPassword
      ? { passwordHash: null }
      : d.newPassword
        ? { passwordHash: hashPassword(d.newPassword) }
        : {};

    const [updated] = await db
      .update(profiles)
      .set({
        ...(d.fullName !== undefined ? { fullName: d.fullName } : {}),
        ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
        ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
        ...(d.avatarUrl !== undefined ? { avatarUrl: d.avatarUrl || null } : {}),
        ...passwordUpdate,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, session.userId))
      .returning({
        id: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        phone: profiles.phone,
        avatarUrl: profiles.avatarUrl,
        role: profiles.role,
        passwordHash: profiles.passwordHash,
      });

    if (!updated) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const token = createSessionToken({
      userId: updated.id,
      email: updated.email,
      phone: updated.phone,
      fullName: updated.fullName,
      role: updated.role,
    });

    const response = NextResponse.json({
      profile: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        avatarUrl: updated.avatarUrl,
        hasPassword: Boolean(updated.passwordHash),
      },
      message: d.resetPassword
        ? "Password has been reset."
        : "Profile settings saved.",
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
    console.error("Update customer profile error:", error);
    return NextResponse.json(
      { error: "Unable to save profile (email or phone may already be in use)." },
      { status: 500 },
    );
  }
}
