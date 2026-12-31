import { and, asc, count, desc, eq, inArray, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  bookingAssignments,
  bookingItemAddons,
  bookingItems,
  bookingSlots,
  bookingStatusHistory,
  bookings,
  commissions,
  couponRedemptions,
  coupons,
  customerAddresses,
  customers,
  mediaAssets,
  homepageSections,
  payments,
  platformSettings,
  professionalAreas,
  professionalDocuments,
  professionalServices,
  professionals,
  profiles,
  refunds,
  reviews,
  serviceAddons,
  serviceAreas,
  serviceAreaPricing,
  serviceCategories,
  serviceLocations,
  servicePackages,
  services,
  supportMessages,
  supportTickets,
  userRoles,
} from "@/db/schema";
import type {
  AdminBookingRow,
  AdminMetrics,
  AvailableSlot,
  BookingDetail,
  BookingSummary,
  CategorySummary,
  HomeSection,
  PlatformConfig,
  ProfessionalJob,
  ReviewSummary,
  ServiceDetail,
  ServiceLocationSummary,
  ServiceSummary,
} from "@/lib/types";

/* ==========================================================================
   Catalog
   ========================================================================== */

export async function getCategories(): Promise<CategorySummary[]> {
  const rows = await db
    .select({
      id: serviceCategories.id,
      slug: serviceCategories.slug,
      name: serviceCategories.name,
      description: serviceCategories.description,
      icon: serviceCategories.icon,
      imageUrl: serviceCategories.imageUrl,
      displayOrder: serviceCategories.displayOrder,
      serviceCount: sql<number>`count(${services.id})::int`,
    })
    .from(serviceCategories)
    .leftJoin(
      services,
      and(
        eq(services.categoryId, serviceCategories.id),
        eq(services.isActive, true),
        eq(services.status, "published"),
      ),
    )
    .where(
      and(
        eq(serviceCategories.isActive, true),
        eq(serviceCategories.status, "published"),
      ),
    )
    .groupBy(serviceCategories.id)
    .orderBy(asc(serviceCategories.displayOrder), asc(serviceCategories.name));

  return rows;
}

export async function getCategoryBySlug(slug: string) {
  const rows = await db
    .select()
    .from(serviceCategories)
    .where(eq(serviceCategories.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export interface ServiceQuery {
  search?: string;
  categorySlugs?: string[];
  maxPriceMinor?: number;
  minPriceMinor?: number;
  maxDuration?: number;
  sort?: "recommended" | "price_low" | "price_high" | "rating" | "duration";
  limit?: number;
  offset?: number;
  locationId?: string;
}

export async function getServices(query: ServiceQuery): Promise<{
  services: ServiceSummary[];
  total: number;
}> {
  const conditions = [
    eq(services.isActive, true),
    eq(services.status, "published"),
  ];

  if (query.search?.trim()) {
    const term = `%${query.search.trim()}%`;
    conditions.push(
      or(
        ilike(services.name, term),
        ilike(services.shortDescription, term),
        ilike(serviceCategories.name, term),
      )!,
    );
  }

  if (query.categorySlugs?.length) {
    conditions.push(inArray(serviceCategories.slug, query.categorySlugs));
  }

  if (query.minPriceMinor !== undefined) {
    conditions.push(sql`${services.basePriceMinor} >= ${query.minPriceMinor}`);
  }
  if (query.maxPriceMinor !== undefined) {
    conditions.push(sql`${services.basePriceMinor} <= ${query.maxPriceMinor}`);
  }
  if (query.maxDuration !== undefined) {
    conditions.push(sql`${services.durationMinutes} <= ${query.maxDuration}`);
  }

  const where = and(...conditions);

  const orderBy = (() => {
    switch (query.sort) {
      case "price_low":
        return [asc(services.basePriceMinor)];
      case "price_high":
        return [desc(services.basePriceMinor)];
      case "rating":
        return [desc(services.ratingAverage), desc(services.ratingCount)];
      case "duration":
        return [asc(services.durationMinutes)];
      default:
        return [
          desc(services.isPopular),
          desc(services.isFeatured),
          desc(services.ratingAverage),
          asc(services.displayOrder),
        ];
    }
  })();

  const rows = await db
    .select({
      id: services.id,
      slug: services.slug,
      name: services.name,
      shortDescription: services.shortDescription,
      categoryId: services.categoryId,
      categoryName: serviceCategories.name,
      categorySlug: serviceCategories.slug,
      pricingModel: services.pricingModel,
      basePriceMinor: services.basePriceMinor,
      maxPriceMinor: services.maxPriceMinor,
      durationMinutes: services.durationMinutes,
      imageUrl: services.imageUrl,
      ratingAverage: services.ratingAverage,
      ratingCount: services.ratingCount,
      isPopular: services.isPopular,
      displayOrder: services.displayOrder,
    })
    .from(services)
    .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .where(where)
    .orderBy(...orderBy)
    .limit(query.limit ?? 60)
    .offset(query.offset ?? 0);

  const [{ total }] = await db
    .select({ total: count() })
    .from(services)
    .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .where(where);

  return { services: rows, total };
}

export async function getServiceBySlug(
  slug: string,
  locationId?: string,
): Promise<ServiceDetail | null> {
  const rows = await db
    .select()
    .from(services)
    .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .where(and(eq(services.slug, slug), eq(services.isActive, true)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const service = row.services;
  const category = row.service_categories;

  const [packageRows, addonRows, related] = await Promise.all([
    db
      .select()
      .from(servicePackages)
      .where(and(eq(servicePackages.serviceId, service.id), eq(servicePackages.isActive, true)))
      .orderBy(asc(servicePackages.displayOrder)),
    db
      .select()
      .from(serviceAddons)
      .where(and(eq(serviceAddons.serviceId, service.id), eq(serviceAddons.isActive, true)))
      .orderBy(asc(serviceAddons.displayOrder)),
    db
      .select({
        id: services.id,
        slug: services.slug,
        name: services.name,
        shortDescription: services.shortDescription,
        categoryId: services.categoryId,
        categoryName: serviceCategories.name,
        categorySlug: serviceCategories.slug,
        pricingModel: services.pricingModel,
        basePriceMinor: services.basePriceMinor,
        maxPriceMinor: services.maxPriceMinor,
        durationMinutes: services.durationMinutes,
        imageUrl: services.imageUrl,
        ratingAverage: services.ratingAverage,
        ratingCount: services.ratingCount,
        isPopular: services.isPopular,
        displayOrder: services.displayOrder,
      })
      .from(services)
      .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
      .where(
        and(
          eq(services.categoryId, service.categoryId),
          eq(services.isActive, true),
          sql`${services.id} <> ${service.id}`,
        ),
      )
      .orderBy(desc(services.ratingAverage), desc(services.ratingCount))
      .limit(4),
  ]);

  let availableInLocation = true;
  if (locationId) {
    const pricing = await db
      .select({ id: serviceAreaPricing.id })
      .from(serviceAreaPricing)
      .where(
        and(
          eq(serviceAreaPricing.serviceId, service.id),
          eq(serviceAreaPricing.locationId, locationId),
          eq(serviceAreaPricing.isActive, true),
        ),
      )
      .limit(1);
    availableInLocation = pricing.length > 0;
  }

  return {
    id: service.id,
    slug: service.slug,
    name: service.name,
    shortDescription: service.shortDescription,
    description: service.description,
    categoryId: service.categoryId,
    categoryName: category.name,
    categorySlug: category.slug,
    pricingModel: service.pricingModel,
    basePriceMinor: service.basePriceMinor,
    maxPriceMinor: service.maxPriceMinor,
    durationMinutes: service.durationMinutes,
    imageUrl: service.imageUrl,
    gallery: service.gallery ?? [],
    inclusions: service.inclusions ?? [],
    exclusions: service.exclusions ?? [],
    instructions: service.instructions ?? [],
    faqs: service.faqs ?? [],
    ratingAverage: service.ratingAverage,
    ratingCount: service.ratingCount,
    isPopular: service.isPopular,
    displayOrder: service.displayOrder,
    metaTitle: service.metaTitle,
    metaDescription: service.metaDescription,
    packages: packageRows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      priceMinor: p.priceMinor,
      originalPriceMinor: p.originalPriceMinor,
      durationMinutes: p.durationMinutes,
      inclusions: p.inclusions ?? [],
      isRecommended: p.isRecommended,
    })),
    addons: addonRows.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      priceMinor: a.priceMinor,
      durationMinutes: a.durationMinutes,
    })),
    relatedServices: related,
    availableInLocation,
  };
}

export async function getServiceReviews(
  serviceId: string,
  limit = 12,
): Promise<ReviewSummary[]> {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      comment: reviews.comment,
      customerName: profiles.fullName,
      serviceName: services.name,
      isVerified: reviews.isVerified,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(customers, eq(customers.id, reviews.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .innerJoin(services, eq(services.id, reviews.serviceId))
    .where(
      and(
        eq(reviews.serviceId, serviceId),
        eq(reviews.isPublished, true),
        eq(reviews.isVerified, true),
      ),
    )
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    customerName: maskReviewName(r.customerName),
    serviceName: r.serviceName,
    isVerified: r.isVerified,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Privacy: show only the customer's first name and last initial. */
function maskReviewName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1]?.[0] ?? ""}.`;
}

export async function getFeaturedServices(limit = 6): Promise<ServiceSummary[]> {
  const { services: rows } = await getServices({ limit });
  return rows;
}

export async function getPopularServices(limit = 6): Promise<ServiceSummary[]> {
  const rows = await db
    .select({
      id: services.id,
      slug: services.slug,
      name: services.name,
      shortDescription: services.shortDescription,
      categoryId: services.categoryId,
      categoryName: serviceCategories.name,
      categorySlug: serviceCategories.slug,
      pricingModel: services.pricingModel,
      basePriceMinor: services.basePriceMinor,
      maxPriceMinor: services.maxPriceMinor,
      durationMinutes: services.durationMinutes,
      imageUrl: services.imageUrl,
      ratingAverage: services.ratingAverage,
      ratingCount: services.ratingCount,
      isPopular: services.isPopular,
      displayOrder: services.displayOrder,
    })
    .from(services)
    .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .where(
      and(
        eq(services.isActive, true),
        eq(services.status, "published"),
        eq(services.isPopular, true),
      ),
    )
    .orderBy(desc(services.ratingAverage), desc(services.ratingCount))
    .limit(limit);

  return rows;
}

/* ==========================================================================
   Locations
   ========================================================================== */

export async function getServiceLocations(): Promise<ServiceLocationSummary[]> {
  return db
    .select({
      id: serviceLocations.id,
      slug: serviceLocations.slug,
      city: serviceLocations.city,
      state: serviceLocations.state,
      isActive: serviceLocations.isActive,
      displayOrder: serviceLocations.displayOrder,
    })
    .from(serviceLocations)
    .where(eq(serviceLocations.isActive, true))
    .orderBy(asc(serviceLocations.displayOrder), asc(serviceLocations.city));
}

export async function getLocationBySlug(slug: string) {
  const rows = await db
    .select()
    .from(serviceLocations)
    .where(and(eq(serviceLocations.slug, slug), eq(serviceLocations.isActive, true)))
    .limit(1);
  return rows[0] ?? null;
}

export async function resolvePinCode(pinCode: string) {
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

export async function getAreasForLocation(locationId: string) {
  return db
    .select()
    .from(serviceAreas)
    .where(eq(serviceAreas.locationId, locationId))
    .orderBy(asc(serviceAreas.name));
}

/* ==========================================================================
   Home & settings
   ========================================================================== */

export async function getHomeSections(): Promise<HomeSection[]> {
  const rows = await db
    .select()
    .from(homepageSections)
    .where(eq(homepageSections.isEnabled, true))
    .orderBy(asc(homepageSections.displayOrder));

  return rows.map((r) => ({
    sectionKey: r.sectionKey,
    title: r.title,
    subtitle: r.subtitle,
    body: r.body,
    imageUrl: r.imageUrl,
    ctaLabel: r.ctaLabel,
    ctaHref: r.ctaHref,
    settings: (r.settings ?? {}) as Record<string, unknown>,
  }));
}

const defaultPlatformConfig: PlatformConfig = {
  brandName: "Nivaas",
  brandTagline: "Home services, done properly",
  supportEmail: "support@nivaas.example",
  supportPhone: "+91 80 4718 2200",
  currency: "INR",
  taxPercent: 18,
  cashAfterServiceEnabled: true,
  onlinePaymentEnabled: false,
  cancellationWindowHours: 4,
};

export async function getPlatformConfig(): Promise<PlatformConfig> {
  const rows = await db
    .select()
    .from(platformSettings)
    .where(
      inArray(platformSettings.key, [
        "brand.name",
        "brand.tagline",
        "support.email",
        "support.phone",
        "billing.tax_percent",
        "payments.cash_after_service_enabled",
        "payments.online_enabled",
        "booking.cancellation_window_hours",
      ]),
    );

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const readString = (key: string, fallback: string) => {
    const v = map.get(key);
    return typeof v === "string" && v.length > 0 ? v : fallback;
  };
  const readNumber = (key: string, fallback: number) => {
    const v = map.get(key);
    return typeof v === "number" ? v : fallback;
  };
  const readBoolean = (key: string, fallback: boolean) => {
    const v = map.get(key);
    return typeof v === "boolean" ? v : fallback;
  };

  return {
    brandName: readString("brand.name", defaultPlatformConfig.brandName),
    brandTagline: readString(
      "brand.tagline",
      defaultPlatformConfig.brandTagline,
    ),
    supportEmail: readString("support.email", defaultPlatformConfig.supportEmail),
    supportPhone: readString("support.phone", defaultPlatformConfig.supportPhone),
    currency: defaultPlatformConfig.currency,
    taxPercent: readNumber(
      "billing.tax_percent",
      defaultPlatformConfig.taxPercent,
    ),
    cashAfterServiceEnabled: readBoolean(
      "payments.cash_after_service_enabled",
      defaultPlatformConfig.cashAfterServiceEnabled,
    ),
    onlinePaymentEnabled: readBoolean(
      "payments.online_enabled",
      defaultPlatformConfig.onlinePaymentEnabled,
    ),
    cancellationWindowHours: readNumber(
      "booking.cancellation_window_hours",
      defaultPlatformConfig.cancellationWindowHours,
    ),
  };
}

/* ==========================================================================
   Bookings
   ========================================================================== */

export async function getCustomerBookings(
  customerId: string,
  statuses?: string[],
): Promise<BookingSummary[]> {
  const conditions = [eq(bookings.customerId, customerId)];
  if (statuses?.length) {
    conditions.push(inArray(bookings.status, statuses as never[]));
  }

  const rows = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      paymentStatus: bookings.paymentStatus,
      paymentMethod: bookings.paymentMethod,
      totalMinor: bookings.totalMinor,
      scheduledDate: bookings.scheduledDate,
      scheduledSlot: bookings.scheduledSlot,
      createdAt: bookings.createdAt,
      addressLine: bookings.addressSnapshot,
      city: bookings.addressSnapshot,
      serviceNames: sql<string[]>`array_agg(${bookingItems.serviceName})`,
      categoryName: sql<string | null>`max(${serviceCategories.name})`,
    })
    .from(bookings)
    .leftJoin(bookingItems, eq(bookingItems.bookingId, bookings.id))
    .leftJoin(services, eq(services.id, bookingItems.serviceId))
    .leftJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .where(and(...conditions))
    .groupBy(bookings.id)
    .orderBy(desc(bookings.createdAt))
    .limit(100);

  return rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    status: r.status,
    paymentStatus: r.paymentStatus,
    paymentMethod: r.paymentMethod,
    totalMinor: r.totalMinor,
    scheduledDate: r.scheduledDate,
    scheduledSlot: r.scheduledSlot,
    serviceNames: r.serviceNames ?? [],
    categoryName: r.categoryName ?? null,
    addressLine: (r.addressLine as { line1?: string })?.line1 ?? "",
    city: (r.city as { city?: string })?.city ?? "",
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getBookingDetail(
  bookingId: string,
): Promise<BookingDetail | null> {
  const rows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  const booking = rows[0];
  if (!booking) return null;

  const [items, timeline, assignment, payment, refund, customerProfile] =
    await Promise.all([
      db
        .select()
        .from(bookingItems)
        .where(eq(bookingItems.bookingId, bookingId))
        .orderBy(asc(bookingItems.createdAt)),
      db
        .select()
        .from(bookingStatusHistory)
        .where(eq(bookingStatusHistory.bookingId, bookingId))
        .orderBy(desc(bookingStatusHistory.createdAt)),
      db
        .select({
          professionalId: professionals.id,
          fullName: profiles.fullName,
          phone: profiles.phone,
          ratingAverage: professionals.ratingAverage,
          ratingCount: professionals.ratingCount,
          assignmentStatus: bookingAssignments.status,
        })
        .from(bookingAssignments)
        .innerJoin(professionals, eq(professionals.id, bookingAssignments.professionalId))
        .innerJoin(profiles, eq(profiles.id, professionals.profileId))
        .where(
          and(
            eq(bookingAssignments.bookingId, bookingId),
            eq(bookingAssignments.status, "accepted"),
          ),
        )
        .limit(1),
      db
        .select()
        .from(payments)
        .where(eq(payments.bookingId, bookingId))
        .limit(1),
      db
        .select()
        .from(refunds)
        .where(eq(refunds.bookingId, bookingId))
        .orderBy(desc(refunds.createdAt))
        .limit(1),
      db
        .select({
          fullName: profiles.fullName,
          email: profiles.email,
          phone: profiles.phone,
        })
        .from(customers)
        .innerJoin(profiles, eq(profiles.id, customers.profileId))
        .where(eq(customers.id, booking.customerId))
        .limit(1),
    ]);

  const addonRows = items.length
    ? await db
        .select()
        .from(bookingItemAddons)
        .where(
          inArray(
            bookingItemAddons.bookingItemId,
            items.map((i) => i.id),
          ),
        )
    : [];

  const customer = customerProfile[0];

  return {
    id: booking.id,
    reference: booking.reference,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    paymentMethod: booking.paymentMethod,
    totalMinor: booking.totalMinor,
    scheduledDate: booking.scheduledDate,
    scheduledSlot: booking.scheduledSlot,
    createdAt: booking.createdAt.toISOString(),
    customerName: customer?.fullName ?? "Customer",
    customerPhone: customer?.phone ?? "",
    customerEmail: customer?.email ?? null,
    locationId: booking.locationId,
    serviceAreaId: booking.serviceAreaId,
    addressSnapshot: booking.addressSnapshot,
    subtotalMinor: booking.subtotalMinor,
    addonsTotalMinor: booking.addonsTotalMinor,
    discountMinor: booking.discountMinor,
    taxMinor: booking.taxMinor,
    couponCode: booking.couponCode,
    notes: booking.notes,
    internalNotes: booking.internalNotes,
    cancelledBy: booking.cancelledBy,
    cancellationReason: booking.cancellationReason,
    completedAt: booking.completedAt?.toISOString() ?? null,
    serviceNames: items.map((i) => i.serviceName),
    categoryName: null,
    addressLine: booking.addressSnapshot.line1,
    city: booking.addressSnapshot.city,
    items: items.map((i) => ({
      id: i.id,
      serviceName: i.serviceName,
      serviceId: i.serviceId,
      pricingModel: i.pricingModel,
      quantity: i.quantity,
      unitPriceMinor: i.unitPriceMinor,
      lineTotalMinor: i.lineTotalMinor,
      durationMinutes: i.durationMinutes,
      addons: addonRows
        .filter((a) => a.bookingItemId === i.id)
        .map((a) => ({
          id: a.id,
          name: a.name,
          priceMinor: a.priceMinor,
        })),
    })),
    timeline: timeline.map((t) => ({
      id: t.id,
      fromStatus: t.fromStatus,
      toStatus: t.toStatus,
      actorRole: t.actorRole,
      note: t.note,
      createdAt: t.createdAt.toISOString(),
    })),
    professional: assignment[0]
      ? {
          id: assignment[0].professionalId ?? "",
          name: assignment[0].fullName ?? "",
          phone: assignment[0].phone ?? "",
          ratingAverage: assignment[0].ratingAverage,
          ratingCount: assignment[0].ratingCount,
        }
      : null,
    payment: payment[0]
      ? {
          id: payment[0].id,
          status: payment[0].status,
          method: payment[0].method,
          amountMinor: payment[0].amountMinor,
          receiptNumber: payment[0].receiptNumber,
          provider: payment[0].provider,
          paidAt: payment[0].paidAt?.toISOString() ?? null,
        }
      : null,
    refund: refund[0]
      ? {
          id: refund[0].id,
          amountMinor: refund[0].amountMinor,
          status: refund[0].status,
          reason: refund[0].reason,
          createdAt: refund[0].createdAt.toISOString(),
        }
      : null,
  };
}

export async function getAvailableSlots(
  locationId: string,
  daysAhead = 14,
): Promise<AvailableSlot[]> {
  const today = new Date();
  const dates: string[] = [];
  for (let i = 0; i < daysAhead; i += 1) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }

  const rows = await db
    .select()
    .from(bookingSlots)
    .where(
      and(
        eq(bookingSlots.locationId, locationId),
        inArray(bookingSlots.slotDate, dates),
      ),
    );

  const byDate = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byDate.get(row.slotDate) ?? [];
    list.push(row);
    byDate.set(row.slotDate, list);
  }

  return dates.map((date) => {
    const dayRows = (byDate.get(date) ?? []).sort((a, b) =>
      a.slotTime.localeCompare(b.slotTime),
    );
    const dateObj = new Date(`${date}T00:00:00`);
    return {
      date,
      label: new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(dateObj),
      slots: dayRows.map((slot) => {
        const remaining = Math.max(0, slot.capacity - slot.bookedCount);
        return {
          time: slot.slotTime,
          label: formatSlotLabel(slot.slotTime),
          available: slot.isActive && remaining > 0,
          remaining,
        };
      }),
    };
  });
}

function formatSlotLabel(time: string) {
  const [h, m] = time.split(":").map(Number);
  const hour = h ?? 0;
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(m ?? 0).padStart(2, "0")} ${suffix}`;
}

/* ==========================================================================
   Admin
   ========================================================================== */

export async function getAdminMetrics(): Promise<AdminMetrics> {
  const [bookingTotals] = await db
    .select({
      total: count(),
      active: sql<number>`count(*) filter (where ${bookings.status} in ('pending_confirmation','confirmed','assigned','on_the_way','arrived','in_progress'))::int`,
      completed: sql<number>`count(*) filter (where ${bookings.status} = 'completed')::int`,
      cancelled: sql<number>`count(*) filter (where ${bookings.status} = 'cancelled')::int`,
      revenue: sql<number>`coalesce(sum(${bookings.totalMinor}) filter (where ${bookings.paymentStatus} = 'paid'), 0)::int`,
      pendingPayments: sql<number>`coalesce(sum(${bookings.totalMinor}) filter (where ${bookings.paymentStatus} in ('unpaid','pending','failed') and ${bookings.paymentMethod} = 'online'), 0)::int`,
    })
    .from(bookings);

  const [refundTotals] = await db
    .select({
      total: sql<number>`coalesce(sum(${refunds.amountMinor}) filter (where ${refunds.status} in ('requested','approved','processing','completed')), 0)::int`,
    })
    .from(refunds);

  const [professionalTotals] = await db
    .select({
      active: sql<number>`count(*) filter (where ${professionals.status} = 'approved')::int`,
      pending: sql<number>`count(*) filter (where ${professionals.status} = 'pending_review')::int`,
    })
    .from(professionals);

  const [customerTotals] = await db
    .select({
      total: count(),
      thisMonth: sql<number>`count(*) filter (where ${customers.createdAt} >= date_trunc('month', now()))::int`,
    })
    .from(customers);

  const [ticketTotals] = await db
    .select({
      open: sql<number>`count(*) filter (where ${supportTickets.status} in ('open','in_progress','waiting_on_customer'))::int`,
    })
    .from(supportTickets);

  return {
    totalBookings: bookingTotals.total,
    activeBookings: bookingTotals.active,
    completedBookings: bookingTotals.completed,
    cancelledBookings: bookingTotals.cancelled,
    revenueMinor: bookingTotals.revenue,
    pendingPaymentsMinor: bookingTotals.pendingPayments,
    refundsMinor: refundTotals.total,
    activeProfessionals: professionalTotals.active,
    pendingProfessionals: professionalTotals.pending,
    totalCustomers: customerTotals.total,
    newCustomersThisMonth: customerTotals.thisMonth,
    openTickets: ticketTotals.open,
  };
}

export async function getAdminBookings(limit = 50): Promise<AdminBookingRow[]> {
  const rows = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      customerName: sql<string>`case when lower(${profiles.fullName}) = 'nivaas customer' then coalesce(${bookings.addressSnapshot}->>'contactName', ${profiles.fullName}) else ${profiles.fullName} end`,
      serviceName: sql<string>`coalesce(max(${bookingItems.serviceName}), '—')`,
      city: sql<string>`max(${bookings.addressSnapshot}->>'city')`,
      status: bookings.status,
      paymentStatus: bookings.paymentStatus,
      totalMinor: bookings.totalMinor,
      scheduledDate: bookings.scheduledDate,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .leftJoin(bookingItems, eq(bookingItems.bookingId, bookings.id))
    .groupBy(bookings.id, profiles.fullName)
    .orderBy(desc(bookings.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    customerName: r.customerName,
    serviceName: r.serviceName,
    city: r.city ?? "",
    status: r.status,
    paymentStatus: r.paymentStatus,
    totalMinor: r.totalMinor,
    scheduledDate: r.scheduledDate,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getPendingProfessionals() {
  const rows = await db
    .select({
      id: professionals.id,
      profileId: professionals.profileId,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      experienceYears: professionals.experienceYears,
      bio: professionals.bio,
      status: professionals.status,
      createdAt: professionals.createdAt,
      documentCount: sql<number>`count(${professionalDocuments.id})::int`,
    })
    .from(professionals)
    .innerJoin(profiles, eq(profiles.id, professionals.profileId))
    .leftJoin(
      professionalDocuments,
      eq(professionalDocuments.professionalId, professionals.id),
    )
    .where(eq(professionals.status, "pending_review"))
    .groupBy(professionals.id, profiles.id)
    .orderBy(asc(professionals.createdAt));

  return rows;
}

/* ==========================================================================
   Professional portal
   ========================================================================== */

export async function getProfessionalJobs(
  professionalId: string,
): Promise<ProfessionalJob[]> {
  const rows = await db
    .select({
      id: bookingAssignments.id,
      bookingId: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      serviceName: sql<string>`coalesce(max(${bookingItems.serviceName}), 'Service')`,
      categoryName: sql<string | null>`max(${serviceCategories.name})`,
      customerName: sql<string>`case when lower(${profiles.fullName}) = 'nivaas customer' then coalesce(${bookings.addressSnapshot}->>'contactName', ${profiles.fullName}) else ${profiles.fullName} end`,
      customerPhone: profiles.phone,
      addressLine: sql<string>`max(${bookings.addressSnapshot}->>'line1')`,
      city: sql<string>`max(${bookings.addressSnapshot}->>'city')`,
      pinCode: sql<string>`max(${bookings.addressSnapshot}->>'pinCode')`,
      scheduledDate: bookings.scheduledDate,
      scheduledSlot: bookings.scheduledSlot,
      totalMinor: bookings.totalMinor,
      commissionMinor: commissions.commissionMinor,
      assignmentStatus: bookingAssignments.status,
      createdAt: bookings.createdAt,
    })
    .from(bookingAssignments)
    .innerJoin(bookings, eq(bookings.id, bookingAssignments.bookingId))
    .leftJoin(bookingItems, eq(bookingItems.bookingId, bookings.id))
    .leftJoin(services, eq(services.id, bookingItems.serviceId))
    .leftJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .leftJoin(
      commissions,
      and(
        eq(commissions.bookingId, bookings.id),
        eq(commissions.professionalId, professionalId),
      ),
    )
    .where(eq(bookingAssignments.professionalId, professionalId))
    .groupBy(
      bookingAssignments.id,
      bookings.id,
      profiles.id,
      commissions.commissionMinor,
    )
    .orderBy(asc(bookings.scheduledDate), asc(bookings.scheduledSlot));

  return rows.map((r) => ({
    id: r.id,
    bookingId: r.bookingId,
    reference: r.reference,
    status: r.status,
    serviceName: r.serviceName,
    categoryName: r.categoryName ?? null,
    customerName: r.customerName,
    customerPhone: r.customerPhone ?? "",
    addressLine: r.addressLine ?? "",
    city: r.city ?? "",
    pinCode: r.pinCode ?? "",
    scheduledDate: r.scheduledDate,
    scheduledSlot: r.scheduledSlot,
    totalMinor: r.totalMinor,
    commissionMinor: r.commissionMinor,
    assignmentStatus: r.assignmentStatus,
    createdAt: r.createdAt.toISOString(),
  }));
}

/* ==========================================================================
   Utilities used by admin + customer
   ========================================================================== */

export async function getCustomerAddresses(customerId: string) {
  return db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.customerId, customerId))
    .orderBy(desc(customerAddresses.isDefault), asc(customerAddresses.createdAt));
}

export async function getValidCoupon(code: string, subtotalMinor: number) {
  const rows = await db
    .select()
    .from(coupons)
    .where(
      and(
        eq(coupons.code, code.toUpperCase()),
        eq(coupons.isActive, true),
        sql`${coupons.validFrom} <= now()`,
        sql`${coupons.validTo} >= now()`,
      ),
    )
    .limit(1);

  const coupon = rows[0];
  if (!coupon) return null;
  if (subtotalMinor < coupon.minOrderMinor) return null;
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return null;
  }
  return coupon;
}

export async function getActiveCoupons() {
  return db
    .select()
    .from(coupons)
    .where(
      and(
        eq(coupons.isActive, true),
        sql`${coupons.validFrom} <= now()`,
        sql`${coupons.validTo} >= now()`,
      ),
    )
    .orderBy(asc(coupons.validTo));
}

export async function getMediaAssets() {
  return db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(100);
}

export async function getSupportTickets() {
  const rows = await db
    .select({
      id: supportTickets.id,
      reference: supportTickets.reference,
      subject: supportTickets.subject,
      category: supportTickets.category,
      priority: supportTickets.priority,
      status: supportTickets.status,
      customerName: profiles.fullName,
      createdAt: supportTickets.createdAt,
      messageCount: sql<number>`count(${supportMessages.id})::int`,
    })
    .from(supportTickets)
    .leftJoin(customers, eq(customers.id, supportTickets.customerId))
    .leftJoin(profiles, eq(profiles.id, customers.profileId))
    .leftJoin(supportMessages, eq(supportMessages.ticketId, supportTickets.id))
    .groupBy(supportTickets.id, profiles.id)
    .orderBy(desc(supportTickets.createdAt))
    .limit(100);

  return rows;
}

export async function getProfessionalServiceIds(professionalId: string) {
  const rows = await db
    .select({ serviceId: professionalServices.serviceId })
    .from(professionalServices)
    .where(eq(professionalServices.professionalId, professionalId));
  return rows.map((r) => r.serviceId);
}

export async function getProfessionalAreas(professionalId: string) {
  return db
    .select({
      id: professionalAreas.id,
      locationId: professionalAreas.locationId,
      city: serviceLocations.city,
      state: serviceLocations.state,
    })
    .from(professionalAreas)
    .innerJoin(
      serviceLocations,
      eq(serviceLocations.id, professionalAreas.locationId),
    )
    .where(eq(professionalAreas.professionalId, professionalId));
}

export async function getProfessionalByProfile(profileId: string) {
  const rows = await db
    .select()
    .from(professionals)
    .where(eq(professionals.profileId, profileId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getCustomerByProfile(profileId: string) {
  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.profileId, profileId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProfileById(id: string) {
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getRolesForUser(profileId: string) {
  const rows = await db
    .select()
    .from(userRoles)
    .where(eq(userRoles.userId, profileId));
  return rows.map((r) => r.role);
}

export async function getCouponRedemptionCount(couponId: string, customerId: string) {
  const rows = await db
    .select({ count: count() })
    .from(couponRedemptions)
    .where(
      and(
        eq(couponRedemptions.couponId, couponId),
        eq(couponRedemptions.customerId, customerId),
      ),
    );
  return rows[0]?.count ?? 0;
}
