import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { customers, supportMessages, supportTickets } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Subject is required.").max(200),
  message: z.string().trim().min(5, "Please describe how we can help.").max(2000),
  category: z.string().trim().max(60).default("general"),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = ticketSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message." },
        { status: 400 },
      );
    }

    let [customer] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.profileId, session.userId))
      .limit(1);

    if (!customer) {
      const [createdCustomer] = await db
        .insert(customers)
        .values({ profileId: session.userId })
        .returning({ id: customers.id });
      customer = createdCustomer;
    }

    const reference = `TKT-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const [ticket] = await db
      .insert(supportTickets)
      .values({
        reference,
        customerId: customer.id,
        subject: parsed.data.subject,
        category: parsed.data.category,
        priority: "normal",
        status: "open",
      })
      .returning();

    await db.insert(supportMessages).values({
      ticketId: ticket.id,
      authorId: session.userId,
      body: parsed.data.message,
      isInternal: false,
    });

    return NextResponse.json(
      {
        ticket: { id: ticket.id, reference: ticket.reference },
        message: `Support request ${ticket.reference} sent to Nivaas Support.`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Support ticket error:", error);
    return NextResponse.json(
      { error: "Unable to send support message." },
      { status: 500 },
    );
  }
}
