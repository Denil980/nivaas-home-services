import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const updateBlogSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  excerpt: z.string().trim().max(320).nullable().optional(),
  body: z.string().trim().min(1).optional(),
  authorName: z.string().trim().max(120).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const raw = await request.json();
    const parsed = updateBlogSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid blog update." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(blogPosts)
      .set({
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.excerpt !== undefined ? { excerpt: d.excerpt || null } : {}),
        ...(d.body !== undefined ? { body: d.body } : {}),
        ...(d.authorName !== undefined ? { authorName: d.authorName } : {}),
        ...(d.status !== undefined
          ? {
              status: d.status,
              publishedAt: d.status === "published" ? new Date() : null,
            }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(blogPosts.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error("Update blog post error:", error);
    return NextResponse.json(
      { error: "Unable to update blog post." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const [deleted] = await db
      .delete(blogPosts)
      .where(eq(blogPosts.id, id))
      .returning({ id: blogPosts.id, title: blogPosts.title });

    if (!deleted) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Delete blog post error:", error);
    return NextResponse.json(
      { error: "Unable to delete blog post." },
      { status: 500 },
    );
  }
}
