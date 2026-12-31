import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createBlogSchema = z.object({
  title: z.string().trim().min(2, "Post title is required.").max(200),
  slug: z.string().trim().max(160).optional(),
  excerpt: z.string().trim().max(320).optional(),
  body: z.string().trim().min(1, "Article content is required."),
  authorName: z.string().trim().max(120).optional(),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createBlogSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid blog post." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const baseSlug = d.slug ? toSlug(d.slug) : toSlug(d.title);
    const slug = `${baseSlug || "post"}-${Date.now().toString(36).slice(-4)}`;

    const [created] = await db
      .insert(blogPosts)
      .values({
        title: d.title,
        slug,
        excerpt: d.excerpt || null,
        body: d.body,
        authorName: d.authorName || session.fullName || "Nivaas Editorial",
        status: d.status,
        publishedAt: d.status === "published" ? new Date() : null,
      })
      .returning();

    return NextResponse.json({ post: created }, { status: 201 });
  } catch (error) {
    console.error("Create blog post error:", error);
    return NextResponse.json(
      { error: "Unable to create blog post." },
      { status: 500 },
    );
  }
}
