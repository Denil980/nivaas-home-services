import { NextResponse } from "next/server";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { hashPassword } from "@/lib/password";

const resetSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number."),
  newPassword: z.string().min(6, "New password must be at least 6 characters.").max(128),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = resetSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reset details." },
        { status: 400 },
      );
    }

    const { identifier, newPassword } = parsed.data;
    const isEmail = identifier.includes("@");
    const normalizedEmail = identifier.toLowerCase();

    const [profile] = await db
      .select({ id: profiles.id })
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
      return NextResponse.json(
        { error: "No account found for that email or phone number." },
        { status: 404 },
      );
    }

    await db
      .update(profiles)
      .set({
        passwordHash: hashPassword(newPassword),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profile.id));

    return NextResponse.json({
      ok: true,
      message: "Password updated! You can now sign in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 },
    );
  }
}
