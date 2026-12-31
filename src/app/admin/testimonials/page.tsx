import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { db } from "@/db";
import { testimonials } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Testimonials",
};

export default async function AdminTestimonialsPage() {
  const items = await db
    .select()
    .from(testimonials)
    .orderBy(desc(testimonials.createdAt));

  return <TestimonialsManager items={items} />;
}
