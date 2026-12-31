import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  bookingAssignments,
  bookingItemAddons,
  bookingItems,
  bookingSlots,
  bookingStatusHistory,
  bookings,
  coupons,
  couponRedemptions,
  customers,
  notifications,
  payments,
  professionalAreas,
  professionalServices,
  professionals,
  profiles,
  serviceAddons,
  serviceAreaPricing,
  serviceAreas,
  serviceLocations,
  servicePackages,
  services,
} from "@/db/schema";
import { generateReference } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";

export interface BookingSelection {
  serviceId: string;
  packageId?: string | null;
  addonIds?: string[];
  quantity?: number;
}

export interface CreateBookingInput {
  customerId: string;
  locationId: string;
  serviceAreaId?: string | null;
  address: {
    line1: string;
    line2?: string | null;
    landmark?: string | null;
    areaName?: string | null;
    city: string;
    state: string;
    pinCode: string;
    contactName: string;
    contactPhone: string;
  };
  scheduledDate: string;
  scheduledSlot: string;
  selections: BookingSelection[];
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
  notes?: string | null;
  contactPhone: string;
}

export interface BookingPricing {
  subtotalMinor: number;
  addonsTotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  taxPercent: number;
  couponApplied: boolean;
  couponMessage: string | null;
}

/**
 * Compute a booking's price entirely from database values.
 *
 * The client never supplies prices. Every figure below is derived from the
 * service, package and add-on rows that exist at the moment of booking, which
 * is what makes the payment amount trustworthy.
 */
export async function computeBookingPricing(
  selections: BookingSelection[],
  couponCode?: string | null,
  taxPercent = 18,
): Promise<BookingPricing> {
  let subtotalMinor = 0;
  let addonsTotalMinor = 0;

  for (const selection of selections) {
    const [serviceRow] = await db
      .select({
        id: services.id,
        name: services.name,
        basePriceMinor: services.basePriceMinor,
        pricingModel: services.pricingModel,
        durationMinutes: services.durationMinutes,
      })
      .from(services)
      .where(and(eq(services.id, selection.serviceId), eq(services.isActive, true)))
      .limit(1);

    if (!serviceRow) {
      throw new Error("One of the selected services is no longer available.");
    }

    const quantity = Math.max(1, selection.quantity ?? 1);

    if (selection.packageId) {
      const [pkg] = await db
        .select({
          id: servicePackages.id,
          priceMinor: servicePackages.priceMinor,
          durationMinutes: servicePackages.durationMinutes,
          isActive: servicePackages.isActive,
        })
        .from(servicePackages)
        .where(
          and(
            eq(servicePackages.id, selection.packageId),
            eq(servicePackages.serviceId, selection.serviceId),
          ),
        )
        .limit(1);

      if (!pkg || !pkg.isActive) {
        throw new Error("A selected package is no longer available.");
      }
      subtotalMinor += pkg.priceMinor * quantity;
    } else {
      subtotalMinor += serviceRow.basePriceMinor * quantity;
    }

    for (const addonId of selection.addonIds ?? []) {
      const [addon] = await db
        .select({
          id: serviceAddons.id,
          priceMinor: serviceAddons.priceMinor,
          isActive: serviceAddons.isActive,
        })
        .from(serviceAddons)
        .where(
          and(
            eq(serviceAddons.id, addonId),
            eq(serviceAddons.serviceId, selection.serviceId),
          ),
        )
        .limit(1);

      if (!addon || !addon.isActive) {
        throw new Error("A selected add-on is no longer available.");
      }
      addonsTotalMinor += addon.priceMinor * quantity;
    }
  }

  const grossMinor = subtotalMinor + addonsTotalMinor;
  let discountMinor = 0;
  let couponApplied = false;
  let couponMessage: string | null = null;

  if (couponCode) {
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(
        and(
          eq(coupons.code, couponCode.toUpperCase()),
          eq(coupons.isActive, true),
          sql`${coupons.validFrom} <= now()`,
          sql`${coupons.validTo} >= now()`,
        ),
      )
      .limit(1);

    if (!coupon) {
      couponMessage = "That coupon code is not valid.";
    } else if (grossMinor < coupon.minOrderMinor) {
      couponMessage = `This coupon requires a minimum order of ${Math.round(coupon.minOrderMinor / 100)}.`;
    } else {
      if (coupon.discountType === "percentage") {
        discountMinor = Math.round((grossMinor * coupon.discountValue) / 100);
        if (coupon.maxDiscountMinor) {
          discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
        }
      } else {
        discountMinor = coupon.discountValue;
      }
      discountMinor = Math.min(discountMinor, grossMinor);
      couponApplied = true;
      couponMessage = `${coupon.code} applied. You saved ${Math.round(discountMinor / 100)}.`;
    }
  }

  const taxableMinor = Math.max(0, grossMinor - discountMinor);
  const taxMinor = Math.round((taxableMinor * taxPercent) / 100);
  const totalMinor = taxableMinor + taxMinor;

  return {
    subtotalMinor,
    addonsTotalMinor,
    discountMinor,
    taxMinor,
    totalMinor,
    taxPercent,
    couponApplied,
    couponMessage,
  };
}

/**
 * Verify the requested slot is genuinely open, inside capacity, and not
 * already fully booked. Runs inside a transaction with a row lock so two
 * concurrent requests cannot both claim the last slot.
 */
export async function reserveSlot(
  locationId: string,
  slotDate: string,
  slotTime: string,
): Promise<{ ok: boolean; reason?: string }> {
  return db.transaction(async (tx) => {
    const slotRows = await tx
      .select()
      .from(bookingSlots)
      .where(
        and(
          eq(bookingSlots.locationId, locationId),
          eq(bookingSlots.slotDate, slotDate),
          eq(bookingSlots.slotTime, slotTime),
        ),
      )
      .limit(1)
      .for("update");

    const slot = slotRows[0];
    if (!slot) {
      return { ok: false, reason: "That time slot is not available." };
    }
    if (!slot.isActive) {
      return { ok: false, reason: "That time slot is no longer active." };
    }
    if (slot.bookedCount >= slot.capacity) {
      return { ok: false, reason: "That time slot has just been fully booked." };
    }

    await tx
      .update(bookingSlots)
      .set({ bookedCount: slot.bookedCount + 1 })
      .where(eq(bookingSlots.id, slot.id));

    return { ok: true };
  });
}

export async function releaseSlot(
  locationId: string,
  slotDate: string,
  slotTime: string,
) {
  await db
    .update(bookingSlots)
    .set({ bookedCount: sql`greatest(0, ${bookingSlots.bookedCount} - 1)` })
    .where(
      and(
        eq(bookingSlots.locationId, locationId),
        eq(bookingSlots.slotDate, slotDate),
        eq(bookingSlots.slotTime, slotTime),
      ),
    );
}

export async function createBooking(
  input: CreateBookingInput,
  taxPercent = 18,
): Promise<{ id: string; reference: string; pricing: BookingPricing }> {
  const pricing = await computeBookingPricing(
    input.selections,
    input.couponCode,
    taxPercent,
  );

  const slotCheck = await reserveSlot(
    input.locationId,
    input.scheduledDate,
    input.scheduledSlot,
  );
  if (!slotCheck.ok) {
    throw new Error(slotCheck.reason ?? "That time slot is not available.");
  }

  try {
    const result = await db.transaction(async (tx) => {
      const reference = generateReference("NV");

      const [booking] = await tx
        .insert(bookings)
        .values({
          reference,
          customerId: input.customerId,
          locationId: input.locationId,
          serviceAreaId: input.serviceAreaId ?? null,
          addressSnapshot: {
            line1: input.address.line1,
            line2: input.address.line2 ?? null,
            landmark: input.address.landmark ?? null,
            city: input.address.city,
            state: input.address.state,
            pinCode: input.address.pinCode,
            contactName: input.address.contactName,
            contactPhone: input.address.contactPhone,
          },
          scheduledDate: input.scheduledDate,
          scheduledSlot: input.scheduledSlot,
          scheduledStart: new Date(`${input.scheduledDate}T${input.scheduledSlot}:00`),
          status: "pending_confirmation",
          paymentStatus: input.paymentMethod === "cash_after_service" ? "unpaid" : "pending",
          paymentMethod: input.paymentMethod,
          subtotalMinor: pricing.subtotalMinor,
          addonsTotalMinor: pricing.addonsTotalMinor,
          discountMinor: pricing.discountMinor,
          taxMinor: pricing.taxMinor,
          totalMinor: pricing.totalMinor,
          couponCode: pricing.couponApplied ? (input.couponCode ?? null) : null,
          notes: input.notes ?? null,
        })
        .returning({ id: bookings.id, reference: bookings.reference });

      for (const selection of input.selections) {
        const [serviceRow] = await tx
          .select({
            id: services.id,
            name: services.name,
            basePriceMinor: services.basePriceMinor,
            pricingModel: services.pricingModel,
            durationMinutes: services.durationMinutes,
          })
          .from(services)
          .where(eq(services.id, selection.serviceId))
          .limit(1);
        if (!serviceRow) continue;

        const quantity = Math.max(1, selection.quantity ?? 1);

        let unitPriceMinor = serviceRow.basePriceMinor;
        let durationMinutes = serviceRow.durationMinutes;

        if (selection.packageId) {
          const [pkg] = await tx
            .select({
              priceMinor: servicePackages.priceMinor,
              durationMinutes: servicePackages.durationMinutes,
            })
            .from(servicePackages)
            .where(eq(servicePackages.id, selection.packageId))
            .limit(1);
          if (pkg) {
            unitPriceMinor = pkg.priceMinor;
            if (pkg.durationMinutes) durationMinutes = pkg.durationMinutes;
          }
        }

        const [item] = await tx
          .insert(bookingItems)
          .values({
            bookingId: booking.id,
            serviceId: serviceRow.id,
            packageId: selection.packageId ?? null,
            serviceName: serviceRow.name,
            pricingModel: serviceRow.pricingModel,
            quantity,
            unitPriceMinor,
            lineTotalMinor: unitPriceMinor * quantity,
            durationMinutes,
          })
          .returning({ id: bookingItems.id });

        for (const addonId of selection.addonIds ?? []) {
          const [addon] = await tx
            .select({
              id: serviceAddons.id,
              name: serviceAddons.name,
              priceMinor: serviceAddons.priceMinor,
            })
            .from(serviceAddons)
            .where(eq(serviceAddons.id, addonId))
            .limit(1);
          if (!addon) continue;

          await tx.insert(bookingItemAddons).values({
            bookingItemId: item.id,
            addonId: addon.id,
            name: addon.name,
            priceMinor: addon.priceMinor,
          });
        }
      }

      await tx.insert(bookingStatusHistory).values({
        bookingId: booking.id,
        fromStatus: null,
        toStatus: "pending_confirmation",
        actorRole: "customer",
        note: "Booking created",
      });

      await tx.insert(payments).values({
        bookingId: booking.id,
        amountMinor: pricing.totalMinor,
        status: input.paymentMethod === "cash_after_service" ? "unpaid" : "pending",
        method: input.paymentMethod,
      });

      if (pricing.couponApplied && input.couponCode) {
        const [coupon] = await tx
          .select({ id: coupons.id })
          .from(coupons)
          .where(eq(coupons.code, input.couponCode.toUpperCase()))
          .limit(1);
        if (coupon) {
          await tx.insert(couponRedemptions).values({
            couponId: coupon.id,
            customerId: input.customerId,
            bookingId: booking.id,
            discountMinor: pricing.discountMinor,
          });
          await tx
            .update(coupons)
            .set({ usageCount: sql`${coupons.usageCount} + 1` })
            .where(eq(coupons.id, coupon.id));
        }
      }

      // Offer the booking to eligible professionals in the location
      const serviceIds = input.selections.map((s) => s.serviceId);
      const eligible = await tx
        .select({ id: professionals.id })
        .from(professionals)
        .innerJoin(professionalServices, eq(professionalServices.professionalId, professionals.id))
        .innerJoin(professionalAreas, eq(professionalAreas.professionalId, professionals.id))
        .where(
          and(
            eq(professionals.status, "approved"),
            eq(professionals.isAvailable, true),
            eq(professionalAreas.locationId, input.locationId),
            sql`${professionalServices.serviceId} in ${serviceIds}`,
          ),
        )
        .limit(5);

      for (const pro of eligible) {
        await tx.insert(bookingAssignments).values({
          bookingId: booking.id,
          professionalId: pro.id,
          status: "offered",
        });
      }

      const [customerProfile] = await tx
        .select({ profileId: customers.profileId })
        .from(customers)
        .where(eq(customers.id, input.customerId))
        .limit(1);

      if (customerProfile) {
        await tx.insert(notifications).values({
          profileId: customerProfile.profileId,
          channel: "in_app",
          title: `Booking ${booking.reference} created`,
          body: `We have received your booking for ${input.scheduledDate} at ${input.scheduledSlot}.`,
          actionUrl: `/dashboard/bookings/${booking.id}`,
          bookingId: booking.id,
        });
      }

      return { id: booking.id, reference: booking.reference };
    });

    return { ...result, pricing };
  } catch (error) {
    await releaseSlot(input.locationId, input.scheduledDate, input.scheduledSlot);
    throw error;
  }
}

export async function isServiceablePin(pinCode: string) {
  const rows = await db
    .select({
      area: serviceAreas,
      location: serviceLocations,
    })
    .from(serviceAreas)
    .innerJoin(serviceLocations, eq(serviceLocations.id, serviceAreas.locationId))
    .where(
      sql`${serviceAreas.pinCodes} @> jsonb_build_array(cast(${pinCode} as text))`,
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function serviceAvailableInLocation(
  serviceId: string,
  locationId: string,
) {
  const rows = await db
    .select({ id: serviceAreaPricing.id })
    .from(serviceAreaPricing)
    .where(
      and(
        eq(serviceAreaPricing.serviceId, serviceId),
        eq(serviceAreaPricing.locationId, locationId),
        eq(serviceAreaPricing.isActive, true),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

export async function getCustomerProfileId(customerId: string) {
  const rows = await db
    .select({ profileId: customers.profileId })
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);
  return rows[0]?.profileId ?? null;
}

export async function getProfileName(profileId: string) {
  const rows = await db
    .select({ fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);
  return rows[0]?.fullName ?? null;
}
