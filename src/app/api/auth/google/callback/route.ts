import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, profiles, userRoles } from "@/db/schema";
import {
  createSessionToken,
  getRedirectForRole,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");

  if (errorParam || !code || !state) {
    return NextResponse.redirect(
      new URL("/login?google_error=cancelled", url.origin),
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("nivaas_oauth_state")?.value;
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(
      new URL("/login?google_error=invalid_state", url.origin),
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?google_setup=1", url.origin));
  }

  try {
    const redirectUri = `${url.origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL("/login?google_error=token_exchange", url.origin),
      );
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(
        new URL("/login?google_error=no_token", url.origin),
      );
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(
        new URL("/login?google_error=userinfo", url.origin),
      );
    }

    const googleUser = (await userRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!googleUser.email) {
      return NextResponse.redirect(
        new URL("/login?google_error=no_email", url.origin),
      );
    }

    const normalizedEmail = googleUser.email.toLowerCase();
    const displayName =
      googleUser.name?.trim() ||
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
          fullName: displayName,
          avatarUrl: googleUser.picture ?? null,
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
      const [updated] = await db
        .update(profiles)
        .set({
          lastLoginAt: new Date(),
          emailVerified: true,
          ...(!profile.avatarUrl && googleUser.picture
            ? { avatarUrl: googleUser.picture }
            : {}),
        })
        .where(eq(profiles.id, profile.id))
        .returning();
      profile = updated;
    }

    if (["admin", "super_admin", "operations", "support"].includes(profile.role)) {
      return NextResponse.redirect(
        new URL("/login?google_error=admin_portal", url.origin),
      );
    }

    const sessionToken = createSessionToken({
      userId: profile.id,
      email: profile.email,
      phone: profile.phone,
      fullName: profile.fullName,
      role: profile.role,
    });

    const redirectTo = getRedirectForRole(profile.role);
    const response = NextResponse.redirect(new URL(redirectTo, url.origin));
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    response.cookies.set("nivaas_oauth_state", "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return NextResponse.redirect(
      new URL("/login?google_error=server", url.origin),
    );
  }
}
