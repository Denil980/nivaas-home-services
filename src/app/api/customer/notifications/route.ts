import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session?.userId) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    const rows = await db
      .select({
        id: notifications.id,
        title: notifications.title,
        body: notifications.body,
        actionUrl: notifications.actionUrl,
        bookingId: notifications.bookingId,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.profileId, session.userId))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    const unreadCount = rows.filter((r) => !r.isRead).length;
    return NextResponse.json({
      notifications: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
      unreadCount,
    });
  } catch (error) {
    console.error("Load notifications error:", error);
    return NextResponse.json(
      { error: "Unable to load notifications." },
      { status: 500 },
    );
  }
}

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  all: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const json = await request.json();
    const parsed = patchSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (parsed.data.all) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.profileId, session.userId));
    } else if (parsed.data.id) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(
            eq(notifications.id, parsed.data.id),
            eq(notifications.profileId, session.userId),
          ),
        );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update notification error:", error);
    return NextResponse.json(
      { error: "Unable to update notifications." },
      { status: 500 },
    );
  }
}
