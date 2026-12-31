import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, BookOpen, Calendar } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Home maintenance guides, seasonal checklists, and expert tips from Nivaas.",
};

export default async function BlogIndexPage() {
  const posts = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.status, "published"))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt));

  return (
    <InfoPageShell
      eyebrow="Journal & Guides"
      title="Nivaas Home Care Blog"
      description="Practical checklists, seasonal maintenance advice, and care guides from our verified technicians."
    >
      {posts.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-white p-6 transition-colors hover:border-brand-400"
            >
              <div className="flex items-center gap-2 text-[0.75rem] font-medium text-ink-400">
                <BookOpen className="size-3.5 text-brand-700" />
                <span>{post.authorName}</span>
                <span aria-hidden="true">&middot;</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3" />
                  {formatDate(post.publishedAt ?? post.createdAt)}
                </span>
              </div>

              <h2 className="mt-3 font-heading text-[1.125rem] font-bold leading-snug text-ink-900">
                <Link href={`/blog/${post.slug}`} className="hover:text-brand-700">
                  {post.title}
                </Link>
              </h2>

              <p className="mt-2.5 flex-1 text-[0.875rem] leading-relaxed text-ink-600 line-clamp-3">
                {post.excerpt ?? post.body}
              </p>

              <Link
                href={`/blog/${post.slug}`}
                className="mt-5 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand-700 hover:text-brand-800"
              >
                Read article
                <ArrowRight className="size-4" />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-10 text-center">
          <p className="text-[0.9375rem] text-ink-500">
            No blog articles published yet. Check back soon!
          </p>
          <Button asChild className="mt-4">
            <Link href="/services">Browse services</Link>
          </Button>
        </div>
      )}
    </InfoPageShell>
  );
}
