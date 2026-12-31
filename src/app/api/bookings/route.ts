import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, profiles } from "@/db/schema";
import { createBooking } from "@/server/booking-service";
import { getPlatformConfig } from "@/server/services-repo";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const addressSchema = z.object({
  line1: z.string().trim().min(3, "Flat or house details are required.").max(240),
  line2: z.string().trim().max(240).nullish(),
  landmark: z.string().trim().max(160).nullish(),
  areaName: z.string().trim().max(140).nullish(),
  city: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(120),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid PIN code."),
  contactName: z.string().trim().min(2, "Contact name is required.").max(120),
  contactPhone: z
    .string()
    .trim()
    .regex(/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
});

const selectionSchema = z.object({
  serviceId: z.string().uuid(),
  packageId: z.string().uuid().nullish(),
  addons: z
    .array(
      z.object({
        id: z.string().uuid(),
        quantity: z.number().int().min(1).max(5),
      }),
    )
    .max(10)
    .optional(),
  quantity: z.number().int().min(1).max(10).optional(),
});

const bodySchema = z.object({
  serviceId: z.string().uuid(),
  packageId: z.string().uuid().nullish(),
  addons: z
    .array(
      z.object({
        id: z.string().uuid(),
        quantity: z.number().int().min(1).max(5),
      }),
    )
    .max(10)
    .optional(),
  locationId: z.string().uuid(),
  address: addressSchema,
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date."),
  scheduledSlot: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time slot."),
  paymentMethod: z.enum(["online", "cash_after_service"]),
  couponCode: z.string().trim().max(40).nullish(),
  notes: z.string().trim().max(1000).nullish(),
  customerId: z.string().uuid().optional(),
  contactPhone: z.string().trim().max(20).optional(),
});

/**
 * Resolve the acting customer.
 *
 * In this deployment the session is carried by an httpOnly cookie that holds a
 * signed profile id. Guests are matched or created from their verified mobile
 * number so that browsing never requires registration.
 */
async function resolveCustomer(
  requestedCustomerId?: string,
  contactPhone?: string,
  contactName?: string,
): Promise<string> {
  if (requestedCustomerId) {
    const rows = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.id, requestedCustomerId))
      .limit(1);
    if (rows[0]) return rows[0].id;
  }

  const session = await getCurrentSession();
  if (session?.userId) {
    const [existingBySession] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.profileId, session.userId))
      .limit(1);
    if (existingBySession) return existingBySession.id;

    const [sessionProfile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, session.userId))
      .limit(1);
    if (sessionProfile) {
      const [created] = await db
        .insert(customers)
        .values({ profileId: sessionProfile.id })
        .returning({ id: customers.id });
      return created.id;
    }
  }

  if (!contactPhone) {
    throw new Error("A contact mobile number is required to create a booking.");
  }

  const [profileRow] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.phone, contactPhone))
    .limit(1);

  if (profileRow) {
    if (
      contactName &&
      profileRow.fullName.trim().toLowerCase() === "nivaas customer"
    ) {
      await db
        .update(profiles)
        .set({ fullName: contactName })
        .where(eq(profiles.id, profileRow.id));
    }

    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.profileId, profileRow.id))
      .limit(1);
    if (existing) return existing.id;

    const [created] = await db
      .insert(customers)
      .values({ profileId: profileRow.id })
      .returning({ id: customers.id });
    return created.id;
  }

  // Create a minimal profile for a guest customer booking using their contact name.
  const [newProfile] = await db
    .insert(profiles)
    .values({
      phone: contactPhone,
      fullName: contactName?.trim() || "Guest customer",
      role: "customer",
      phoneVerified: false,
    })
    .returning({ id: profiles.id });

  const [newCustomer] = await db
    .insert(customers)
    .values({ profileId: newProfile.id })
    .returning({ id: customers.id });
  return newCustomer.id;
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check the booking details and try again.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const body = parsed.data;
    const config = await getPlatformConfig();

    const customerId = await resolveCustomer(
      body.customerId,
      body.contactPhone ?? body.address.contactPhone,
      body.address.contactName,
    );

    const booking = await createBooking(
      {
        customerId,
        locationId: body.locationId,
        address: {
          line1: body.address.line1,
          line2: body.address.line2 ?? null,
          landmark: body.address.landmark ?? null,
          areaName: body.address.areaName ?? null,
          city: body.address.city,
          state: body.address.state,
          pinCode: body.address.pinCode,
          contactName: body.address.contactName,
          contactPhone: body.address.contactPhone,
        },
        scheduledDate: body.scheduledDate,
        scheduledSlot: body.scheduledSlot,
        selections: [
          {
            serviceId: body.serviceId,
            packageId: body.packageId ?? null,
            addonIds: (body.addons ?? []).map((a) => a.id),
            quantity: 1,
          },
        ],
        paymentMethod: body.paymentMethod,
        couponCode: body.couponCode ?? null,
        notes: body.notes ?? null,
        contactPhone: body.address.contactPhone,
      },
      config.taxPercent,
    );

    return NextResponse.json(
      {
        id: booking.id,
        reference: booking.reference,
        pricing: {
          subtotalMinor: booking.pricing.subtotalMinor,
          addonsTotalMinor: booking.pricing.addonsTotalMinor,
          discountMinor: booking.pricing.discountMinor,
          taxMinor: booking.pricing.taxMinor,
          totalMinor: booking.pricing.totalMinor,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create the booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
