import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  auditLogs,
  notifications,
  professionals,
  profiles,
  userRoles,
} from "@/db/schema";
import { getProfileById } from "@/server/services-repo";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["approve", "reject", "suspend", "reinstate"]),
  reason: z.string().trim().max(500).optional(),
});

/**
 * Resolves the acting administrator from the session.
 *
 * The demo deployment reads the administrator profile id from the
 * environment. A production rollout replaces this with the authenticated
 * session value, and the role check below is unchanged.
 */
async function requireAdmin() {
  const session = await getCurrentSession();
  if (!session?.userId) {
    return { error: "Please sign in as an administrator." } as const;
  }

  const profile = await getProfileById(session.userId);
  if (!profile) {
    return { error: "The administrator account could not be found." } as const;
  }

  const privileged = ["admin", "super_admin", "operations"];
  if (!privileged.includes(profile.role)) {
    return { error: "Your role cannot manage professionals." } as const;
  }

  return { actor: profile } as const;
}

/** Renders the completed form of an action for error messages. */
function pastTense(action: string) {
  switch (action) {
    case "approve":
      return "approved";
    case "reject":
      return "rejected";
    case "suspend":
      return "suspended";
    case "reinstate":
      return "reinstated";
    default:
      return action;
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid action is required." },
      { status: 400 },
    );
  }

  const auth = await requireAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const target = await db
    .select({
      id: professionals.id,
      profileId: professionals.profileId,
      status: professionals.status,
      fullName: profiles.fullName,
    })
    .from(professionals)
    .innerJoin(profiles, eq(profiles.id, professionals.profileId))
    .where(eq(professionals.id, id))
    .limit(1);

  const professional = target[0];
  if (!professional) {
    return NextResponse.json(
      { error: "That professional could not be found." },
      { status: 404 },
    );
  }

  const { action, reason } = parsed.data;

  const transitions: Record<string, { from: string[]; to: string }> = {
    approve: { from: ["pending_review", "rejected", "suspended"], to: "approved" },
    reject: { from: ["pending_review"], to: "rejected" },
    suspend: { from: ["approved"], to: "suspended" },
    reinstate: { from: ["suspended"], to: "approved" },
  };

  const rule = transitions[action];
  if (!rule.from.includes(professional.status)) {
    return NextResponse.json(
      {
        error: `A professional who is "${professional.status.replace(/_/g, " ")}" cannot be ${pastTense(action)} from here.`,
      },
      { status: 409 },
    );
  }

  await db.transaction(async (tx) => {
    await tx
      .update(professionals)
      .set({
        status: rule.to as never,
        rejectionReason: action === "reject" ? (reason ?? null) : null,
        approvedAt: rule.to === "approved" ? new Date() : null,
        approvedBy: rule.to === "approved" ? auth.actor.id : null,
        isAvailable: rule.to === "approved",
        updatedAt: new Date(),
      })
      .where(eq(professionals.id, id));

    await tx.insert(auditLogs).values({
      actorId: auth.actor.id,
      actorRole: auth.actor.role,
      action: `professional.${action}`,
      entityType: "professional",
      entityId: id,
      metadata: {
        previousStatus: professional.status,
        newStatus: rule.to,
        reason: reason ?? null,
      },
    });

    await tx.insert(notifications).values({
      profileId: professional.profileId,
      channel: "in_app",
      title:
        action === "approve"
          ? "Your partner application is approved"
          : action === "reject"
            ? "Your partner application was not approved"
            : action === "suspend"
              ? "Your partner account has been suspended"
              : "Your partner account has been reinstated",
      body:
        action === "approve"
          ? "You can now receive bookings on Nivaas."
          : reason
            ? reason
            : "Contact support for details.",
      actionUrl: "/partner",
    });
  });

  const messages: Record<string, string> = {
    approve: `${professional.fullName} can now receive bookings.`,
    reject: `${professional.fullName} has been notified of the decision.`,
    suspend: `${professional.fullName} can no longer receive bookings.`,
    reinstate: `${professional.fullName} can receive bookings again.`,
  };

  return NextResponse.json({ ok: true, message: messages[action] });
}
