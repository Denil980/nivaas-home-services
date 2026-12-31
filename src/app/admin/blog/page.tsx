import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { BlogManager } from "@/components/admin/blog-manager";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog",
};

export default async function AdminBlogPage() {
  const posts = await db
    .select()
    .from(blogPosts)
    .orderBy(desc(blogPosts.createdAt));

  return <BlogManager posts={posts} />;
}
