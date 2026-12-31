import { and, asc, count, desc, eq, inArray, sql, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  bookingItems,
  bookings,
  coupons,
  customerAddresses,
  customers,
  homepageSections,
  mediaAssets,
  payments,
  professionals,
  profiles,
  refunds,
  serviceAreas,
  serviceCategories,
  serviceLocations,
  servicePackages,
  services,
  supportMessages,
  supportTickets,
} from "@/db/schema";
import type { TrendPoint } from "@/components/admin/charts";

/**
 * Admin reporting queries.
 *
 * Every figure is derived from the live database so the console never shows
 * placeholder numbers.
 */

export async function getBookingTrend(days = 30): Promise<TrendPoint[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const rows = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${bookings.createdAt}), 'YYYY-MM-DD')`,
      bookings: count(),
      revenueMinor: sql<number>`coalesce(sum(${bookings.totalMinor}) filter (where ${bookings.paymentStatus} = 'paid'), 0)::int`,
    })
    .from(bookings)
    .where(gte(bookings.createdAt, since))
    .groupBy(sql`date_trunc('day', ${bookings.createdAt})`)
    .orderBy(asc(sql`date_trunc('day', ${bookings.createdAt})`));

  return rows.map((row) => ({
    label: new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
    }).format(new Date(row.day)),
    bookings: row.bookings,
    revenueMinor: row.revenueMinor,
  }));
}

export async function getStatusBreakdown() {
  const rows = await db
    .select({ name: bookings.status, value: count() })
    .from(bookings)
    .groupBy(bookings.status);

  return rows.map((row) => ({
    name: row.name as string,
    value: row.value,
  }));
}

export async function getTopServices(limit = 6) {
  const rows = await db
    .select({
      id: services.id,
      name: services.name,
      slug: services.slug,
      bookings: count(),
      revenueMinor: sql<number>`coalesce(sum(${bookingItems.lineTotalMinor}), 0)::int`,
    })
    .from(bookingItems)
    .innerJoin(services, eq(services.id, bookingItems.serviceId))
    .groupBy(services.id)
    .orderBy(desc(count()))
    .limit(limit);

  return rows;
}

export async function getCategoryBreakdown() {
  const rows = await db
    .select({
      name: serviceCategories.name,
      value: count(),
    })
    .from(serviceCategories)
    .leftJoin(
      services,
      and(
        eq(services.categoryId, serviceCategories.id),
        eq(services.isActive, true),
      ),
    )
    .groupBy(serviceCategories.id)
    .orderBy(asc(serviceCategories.displayOrder));

  return rows.map((row) => ({
    name: row.name,
    value: row.value,
  }));
}

export async function getAdminBookingList(limit = 50) {
  const rows = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      customerName: sql<string>`case when lower(${profiles.fullName}) = 'nivaas customer' then coalesce(${bookings.addressSnapshot}->>'contactName', ${profiles.fullName}) else ${profiles.fullName} end`,
      serviceName: sql<string>`coalesce(max(${bookingItems.serviceName}), '—')`,
      city: sql<string>`max(${bookings.addressSnapshot}->>'city')`,
      status: bookings.status,
      cancellationReason: bookings.cancellationReason,
      paymentStatus: bookings.paymentStatus,
      paymentMethod: bookings.paymentMethod,
      totalMinor: bookings.totalMinor,
      scheduledDate: bookings.scheduledDate,
      scheduledSlot: bookings.scheduledSlot,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .leftJoin(bookingItems, eq(bookingItems.bookingId, bookings.id))
    .groupBy(bookings.id, profiles.fullName)
    .orderBy(desc(bookings.createdAt))
    .limit(limit);

  return rows;
}

export async function getAdminCustomers(limit = 100) {
  const rows = await db
    .select({
      id: customers.id,
      name: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      referralCode: customers.referralCode,
      marketingOptIn: customers.marketingOptIn,
      createdAt: customers.createdAt,
      bookings: sql<number>`count(${bookings.id})::int`,
      spendMinor: sql<number>`coalesce(sum(${bookings.totalMinor}), 0)::int`,
    })
    .from(customers)
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .leftJoin(bookings, eq(bookings.customerId, customers.id))
    .groupBy(customers.id, profiles.id)
    .orderBy(desc(customers.createdAt))
    .limit(limit);

  return rows;
}

export async function getAdminProfessionals(status?: string) {
  const conditions = status
    ? [eq(professionals.status, status as never)]
    : [];

  const rows = await db
    .select({
      id: professionals.id,
      name: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      status: professionals.status,
      experienceYears: professionals.experienceYears,
      commissionPercent: professionals.commissionPercent,
      ratingAverage: professionals.ratingAverage,
      ratingCount: professionals.ratingCount,
      totalJobsCompleted: professionals.totalJobsCompleted,
      isAvailable: professionals.isAvailable,
      createdAt: professionals.createdAt,
    })
    .from(professionals)
    .innerJoin(profiles, eq(profiles.id, professionals.profileId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(professionals.createdAt))
    .limit(200);

  return rows;
}

export async function getAdminPayments(limit = 100) {
  const rows = await db
    .select({
      id: payments.id,
      bookingId: payments.bookingId,
      reference: bookings.reference,
      customerName: sql<string>`case when lower(${profiles.fullName}) = 'nivaas customer' then coalesce(${bookings.addressSnapshot}->>'contactName', ${profiles.fullName}) else ${profiles.fullName} end`,
      amountMinor: payments.amountMinor,
      status: payments.status,
      method: payments.method,
      provider: payments.provider,
      receiptNumber: payments.receiptNumber,
      paidAt: payments.paidAt,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .innerJoin(bookings, eq(bookings.id, payments.bookingId))
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .orderBy(desc(payments.createdAt))
    .limit(limit);

  return rows;
}

export async function getAdminRefunds() {
  const rows = await db
    .select({
      id: refunds.id,
      bookingId: refunds.bookingId,
      reference: bookings.reference,
      customerName: sql<string>`case when lower(${profiles.fullName}) = 'nivaas customer' then coalesce(${bookings.addressSnapshot}->>'contactName', ${profiles.fullName}) else ${profiles.fullName} end`,
      amountMinor: refunds.amountMinor,
      status: refunds.status,
      reason: refunds.reason,
      createdAt: refunds.createdAt,
    })
    .from(refunds)
    .innerJoin(bookings, eq(bookings.id, refunds.bookingId))
    .innerJoin(customers, eq(customers.id, bookings.customerId))
    .innerJoin(profiles, eq(profiles.id, customers.profileId))
    .orderBy(desc(refunds.createdAt))
    .limit(100);

  return rows;
}

export async function getAdminCoupons() {
  return db
    .select()
    .from(coupons)
    .orderBy(desc(coupons.createdAt))
    .limit(100);
}

export async function getAdminLocations() {
  const rows = await db
    .select({
      id: serviceLocations.id,
      city: serviceLocations.city,
      state: serviceLocations.state,
      slug: serviceLocations.slug,
      isActive: serviceLocations.isActive,
      displayOrder: serviceLocations.displayOrder,
      areas: sql<number>`count(${serviceAreas.id})::int`,
    })
    .from(serviceLocations)
    .leftJoin(serviceAreas, eq(serviceAreas.locationId, serviceLocations.id))
    .groupBy(serviceLocations.id)
    .orderBy(asc(serviceLocations.displayOrder));

  return rows;
}

export async function getAdminCategories() {
  const rows = await db
    .select({
      id: serviceCategories.id,
      name: serviceCategories.name,
      slug: serviceCategories.slug,
      description: serviceCategories.description,
      imageUrl: serviceCategories.imageUrl,
      displayOrder: serviceCategories.displayOrder,
      isActive: serviceCategories.isActive,
      status: serviceCategories.status,
      services: sql<number>`count(${services.id})::int`,
    })
    .from(serviceCategories)
    .leftJoin(services, eq(services.categoryId, serviceCategories.id))
    .groupBy(serviceCategories.id)
    .orderBy(asc(serviceCategories.displayOrder));

  return rows;
}

export async function getAdminServices(limit = 200) {
  const rows = await db
    .select({
      id: services.id,
      name: services.name,
      slug: services.slug,
      categoryId: services.categoryId,
      categoryName: serviceCategories.name,
      pricingModel: services.pricingModel,
      basePriceMinor: services.basePriceMinor,
      maxPriceMinor: services.maxPriceMinor,
      durationMinutes: services.durationMinutes,
      shortDescription: services.shortDescription,
      description: services.description,
      inclusions: services.inclusions,
      exclusions: services.exclusions,
      imageUrl: services.imageUrl,
      isActive: services.isActive,
      status: services.status,
      isFeatured: services.isFeatured,
      ratingCount: services.ratingCount,
      packages: sql<number>`count(${servicePackages.id})::int`,
    })
    .from(services)
    .innerJoin(serviceCategories, eq(serviceCategories.id, services.categoryId))
    .leftJoin(servicePackages, eq(servicePackages.serviceId, services.id))
    .groupBy(
      services.id,
      serviceCategories.id,
      serviceCategories.name,
      serviceCategories.displayOrder,
    )
    .orderBy(asc(serviceCategories.displayOrder), asc(services.name))
    .limit(limit);

  return rows;
}

export async function getAdminTickets() {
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
    .groupBy(supportTickets.id, profiles.fullName)
    .orderBy(desc(supportTickets.createdAt))
    .limit(100);

  return rows;
}

export async function getAdminHomepageSections() {
  return db
    .select()
    .from(homepageSections)
    .orderBy(asc(homepageSections.displayOrder));
}

export async function getAdminMediaAssets() {
  return db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(60);
}

export async function getAdminAuditLogs(limit = 40) {
  const rows = await db
    .select({
      id: auditLogs.id,
      actorName: profiles.fullName,
      actorRole: auditLogs.actorRole,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(profiles, eq(profiles.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);

  return rows;
}

export async function getAdminAddressCount() {
  const [row] = await db.select({ count: count() }).from(customerAddresses);
  return row?.count ?? 0;
}

export async function getAdminUsers() {
  return db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      phone: profiles.phone,
      role: profiles.role,
      isActive: profiles.isActive,
      lastLoginAt: profiles.lastLoginAt,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .where(inArray(profiles.role, ["super_admin", "admin", "operations", "support"]))
    .orderBy(desc(profiles.createdAt));
}
