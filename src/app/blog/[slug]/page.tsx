import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [post] = await db
    .select({ title: blogPosts.title, excerpt: blogPosts.excerpt })
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")))
    .limit(1);

  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")))
    .limit(1);

  if (!post) notFound();

  return (
    <InfoPageShell
      eyebrow={`Blog · ${post.authorName}`}
      title={post.title}
      description={post.excerpt ?? ""}
    >
      <div className="max-w-3xl whitespace-pre-line rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 text-[0.9375rem] leading-relaxed text-ink-700">
        {post.body}
      </div>
    </InfoPageShell>
  );
}
