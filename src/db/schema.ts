import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ==========================================================================
   Enumerations
   ========================================================================== */

export const userRole = pgEnum("user_role", [
  "customer",
  "professional",
  "support",
  "operations",
  "admin",
  "super_admin",
]);

export const bookingStatus = pgEnum("booking_status", [
  "pending_confirmation",
  "confirmed",
  "assigned",
  "on_the_way",
  "arrived",
  "in_progress",
  "completed",
  "cancelled",
]);

export const paymentStatus = pgEnum("payment_status", [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "partially_refunded",
  "refunded",
]);

export const paymentMethod = pgEnum("payment_method", [
  "online",
  "cash_after_service",
]);

export const refundStatus = pgEnum("refund_status", [
  "requested",
  "approved",
  "processing",
  "completed",
  "failed",
  "rejected",
]);

export const assignmentStatus = pgEnum("assignment_status", [
  "offered",
  "accepted",
  "declined",
  "revoked",
]);

export const professionalStatus = pgEnum("professional_status", [
  "pending_review",
  "approved",
  "rejected",
  "suspended",
]);

export const ticketStatus = pgEnum("ticket_status", [
  "open",
  "in_progress",
  "waiting_on_customer",
  "resolved",
  "closed",
]);

export const ticketPriority = pgEnum("ticket_priority", [
  "low",
  "normal",
  "high",
  "urgent",
]);

export const notificationChannel = pgEnum("notification_channel", [
  "in_app",
  "email",
  "sms",
  "whatsapp",
]);

export const pricingModel = pgEnum("pricing_model", [
  "fixed",
  "starting_from",
  "inspection",
  "quotation",
]);

export const contentStatus = pgEnum("content_status", [
  "draft",
  "published",
  "archived",
]);

/* ==========================================================================
   Identity & access
   ========================================================================== */

export const profiles = pgTable(
  "profiles",
  {
    id: uuidPrimaryKey(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 20 }),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    avatarUrl: text("avatar_url"),
    passwordHash: text("password_hash"),
    dateOfBirth: text("date_of_birth"),
    role: userRole("role").notNull().default("customer"),
    isActive: boolean("is_active").notNull().default(true),
    emailVerified: boolean("email_verified").notNull().default(false),
    phoneVerified: boolean("phone_verified").notNull().default(false),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("profiles_email_key").on(sql`lower(${t.email})`),
    uniqueIndex("profiles_phone_key").on(t.phone),
    index("profiles_role_idx").on(t.role),
  ],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: userRole("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_roles_user_role_key").on(t.userId, t.role),
    index("user_roles_user_idx").on(t.userId),
  ],
);

export const customers = pgTable(
  "customers",
  {
    id: uuidPrimaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    defaultCityId: uuid("default_city_id"),
    referralCode: varchar("referral_code", { length: 24 }).unique(),
    referredByCustomerId: uuid("referred_by_customer_id"),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("customers_profile_key").on(t.profileId),
    index("customers_referral_idx").on(t.referralCode),
  ],
);

/* ==========================================================================
   Service catalog
   ========================================================================== */

export const serviceCategories = pgTable(
  "service_categories",
  {
    id: uuidPrimaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    icon: varchar("icon", { length: 60 }),
    imageUrl: text("image_url"),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    status: contentStatus("status").notNull().default("published"),
    metaTitle: varchar("meta_title", { length: 160 }),
    metaDescription: varchar("meta_description", { length: 320 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("service_categories_slug_key").on(t.slug),
    index("service_categories_order_idx").on(t.displayOrder),
  ],
);

export const serviceSubcategories = pgTable(
  "service_subcategories",
  {
    id: uuidPrimaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => serviceCategories.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("service_subcategories_slug_key").on(t.slug),
    index("service_subcategories_category_idx").on(t.categoryId),
  ],
);

export const services = pgTable(
  "services",
  {
    id: uuidPrimaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => serviceCategories.id, { onDelete: "restrict" }),
    subcategoryId: uuid("subcategory_id").references(() => serviceSubcategories.id, {
      onDelete: "set null",
    }),
    slug: varchar("slug", { length: 160 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    shortDescription: varchar("short_description", { length: 320 }),
    description: text("description"),
    pricingModel: pricingModel("pricing_model").notNull().default("fixed"),
    basePriceMinor: integer("base_price_minor").notNull().default(0),
    maxPriceMinor: integer("max_price_minor"),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    imageUrl: text("image_url"),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    inclusions: jsonb("inclusions").$type<string[]>().notNull().default([]),
    exclusions: jsonb("exclusions").$type<string[]>().notNull().default([]),
    instructions: jsonb("instructions").$type<string[]>().notNull().default([]),
    faqs: jsonb("faqs").$type<{ question: string; answer: string }[]>().notNull().default([]),
    ratingAverage: real("rating_average").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
    isPopular: boolean("is_popular").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    status: contentStatus("status").notNull().default("published"),
    displayOrder: integer("display_order").notNull().default(0),
    metaTitle: varchar("meta_title", { length: 160 }),
    metaDescription: varchar("meta_description", { length: 320 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("services_slug_key").on(t.slug),
    index("services_category_idx").on(t.categoryId),
    index("services_subcategory_idx").on(t.subcategoryId),
    index("services_status_idx").on(t.status, t.isActive),
    index("services_featured_idx").on(t.isFeatured),
    index("services_price_idx").on(t.basePriceMinor),
  ],
);

export const servicePackages = pgTable(
  "service_packages",
  {
    id: uuidPrimaryKey(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 140 }).notNull(),
    description: text("description"),
    priceMinor: integer("price_minor").notNull(),
    originalPriceMinor: integer("original_price_minor"),
    durationMinutes: integer("duration_minutes"),
    inclusions: jsonb("inclusions").$type<string[]>().notNull().default([]),
    isRecommended: boolean("is_recommended").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("service_packages_service_idx").on(t.serviceId),
  ],
);

export const serviceAddons = pgTable(
  "service_addons",
  {
    id: uuidPrimaryKey(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 140 }).notNull(),
    description: text("description"),
    priceMinor: integer("price_minor").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("service_addons_service_idx").on(t.serviceId),
  ],
);

/* ==========================================================================
   Locations & pricing
   ========================================================================== */

export const serviceLocations = pgTable(
  "service_locations",
  {
    id: uuidPrimaryKey(),
    city: varchar("city", { length: 120 }).notNull(),
    state: varchar("state", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("service_locations_slug_key").on(t.slug),
    uniqueIndex("service_locations_city_state_key").on(t.city, t.state),
  ],
);

export const serviceAreas = pgTable(
  "service_areas",
  {
    id: uuidPrimaryKey(),
    locationId: uuid("location_id")
      .notNull()
      .references(() => serviceLocations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 140 }).notNull(),
    pinCodes: jsonb("pin_codes").$type<string[]>().notNull().default([]),
    isServiceable: boolean("is_serviceable").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("service_areas_location_idx").on(t.locationId),
  ],
);

export const serviceAreaPricing = pgTable(
  "service_area_pricing",
  {
    id: uuidPrimaryKey(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => serviceLocations.id, { onDelete: "cascade" }),
    priceModifierPercent: numeric("price_modifier_percent", {
      precision: 6,
      scale: 2,
    })
      .notNull()
      .default("0"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("service_area_pricing_unique_key").on(t.serviceId, t.locationId),
  ],
);

/* ==========================================================================
   Professionals
   ========================================================================== */

export const professionals = pgTable(
  "professionals",
  {
    id: uuidPrimaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    bio: text("bio"),
    experienceYears: integer("experience_years").notNull().default(0),
    status: professionalStatus("status").notNull().default("pending_review"),
    rejectionReason: text("rejection_reason"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: uuid("approved_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 })
      .notNull()
      .default("18"),
    idNumber: varchar("id_number", { length: 60 }),
    idDocumentType: varchar("id_document_type", { length: 40 }),
    isAvailable: boolean("is_available").notNull().default(true),
    totalJobsCompleted: integer("total_jobs_completed").notNull().default(0),
    ratingAverage: real("rating_average").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("professionals_profile_key").on(t.profileId),
    index("professionals_status_idx").on(t.status),
  ],
);

export const professionalDocuments = pgTable(
  "professional_documents",
  {
    id: uuidPrimaryKey(),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    documentType: varchar("document_type", { length: 40 }).notNull(),
    storagePath: text("storage_path").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: varchar("mime_type", { length: 80 }),
    verificationStatus: contentStatus("verification_status")
      .notNull()
      .default("draft"),
    reviewedBy: uuid("reviewed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("professional_documents_professional_idx").on(t.professionalId),
  ],
);

export const professionalServices = pgTable(
  "professional_services",
  {
    id: uuidPrimaryKey(),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    proficiency: varchar("proficiency", { length: 40 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("professional_services_unique_key").on(t.professionalId, t.serviceId),
  ],
);

export const professionalAreas = pgTable(
  "professional_areas",
  {
    id: uuidPrimaryKey(),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => serviceLocations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("professional_areas_unique_key").on(t.professionalId, t.locationId),
  ],
);

export const professionalAvailability = pgTable(
  "professional_availability",
  {
    id: uuidPrimaryKey(),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    startTime: varchar("start_time", { length: 5 }).notNull(),
    endTime: varchar("end_time", { length: 5 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("professional_availability_professional_idx").on(t.professionalId),
  ],
);

/* ==========================================================================
   Bookings
   ========================================================================== */

export const bookings = pgTable(
  "bookings",
  {
    id: uuidPrimaryKey(),
    reference: varchar("reference", { length: 24 }).notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    locationId: uuid("location_id").references(() => serviceLocations.id, {
      onDelete: "set null",
    }),
    serviceAreaId: uuid("service_area_id").references(() => serviceAreas.id, {
      onDelete: "set null",
    }),
    addressSnapshot: jsonb("address_snapshot").$type<{
      line1: string;
      line2?: string | null;
      landmark?: string | null;
      city: string;
      state: string;
      pinCode: string;
      contactName: string;
      contactPhone: string;
    }>().notNull(),
    scheduledDate: text("scheduled_date").notNull(),
    scheduledSlot: varchar("scheduled_slot", { length: 20 }).notNull(),
    scheduledStart: timestamp("scheduled_start", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("pending_confirmation"),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    paymentMethod: paymentMethod("payment_method").notNull().default("online"),
    subtotalMinor: integer("subtotal_minor").notNull().default(0),
    addonsTotalMinor: integer("addons_total_minor").notNull().default(0),
    discountMinor: integer("discount_minor").notNull().default(0),
    taxMinor: integer("tax_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull().default(0),
    couponCode: varchar("coupon_code", { length: 40 }),
    notes: text("notes"),
    internalNotes: text("internal_notes"),
    cancellationReason: text("cancellation_reason"),
    cancelledBy: varchar("cancelled_by", { length: 30 }),
    customerStartOtp: varchar("customer_start_otp", { length: 8 }),
    customerStartOtpVerifiedAt: timestamp("customer_start_otp_verified_at", {
      withTimezone: true,
    }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("bookings_reference_key").on(t.reference),
    index("bookings_customer_idx").on(t.customerId),
    index("bookings_status_idx").on(t.status),
    index("bookings_schedule_idx").on(t.scheduledDate, t.scheduledSlot),
    index("bookings_payment_idx").on(t.paymentStatus),
    index("bookings_created_idx").on(t.createdAt),
  ],
);

export const bookingItems = pgTable(
  "booking_items",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    packageId: uuid("package_id").references(() => servicePackages.id, {
      onDelete: "set null",
    }),
    serviceName: varchar("service_name", { length: 160 }).notNull(),
    pricingModel: pricingModel("pricing_model").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    lineTotalMinor: integer("line_total_minor").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_items_booking_idx").on(t.bookingId),
    index("booking_items_service_idx").on(t.serviceId),
  ],
);

export const bookingItemAddons = pgTable(
  "booking_item_addons",
  {
    id: uuidPrimaryKey(),
    bookingItemId: uuid("booking_item_id")
      .notNull()
      .references(() => bookingItems.id, { onDelete: "cascade" }),
    addonId: uuid("addon_id").references(() => serviceAddons.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 140 }).notNull(),
    priceMinor: integer("price_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_item_addons_item_idx").on(t.bookingItemId),
  ],
);

export const bookingAssignments = pgTable(
  "booking_assignments",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    professionalId: uuid("professional_id").references(() => professionals.id, {
      onDelete: "set null",
    }),
    status: assignmentStatus("status").notNull().default("offered"),
    offeredAt: timestamp("offered_at", { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    declineReason: text("decline_reason"),
    assignedBy: uuid("assigned_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_assignments_booking_idx").on(t.bookingId),
    index("booking_assignments_professional_idx").on(t.professionalId),
  ],
);

export const bookingStatusHistory = pgTable(
  "booking_status_history",
  {
    id: serial("id").primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    fromStatus: bookingStatus("from_status"),
    toStatus: bookingStatus("to_status").notNull(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    actorRole: varchar("actor_role", { length: 30 }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_status_history_booking_idx").on(t.bookingId),
  ],
);

export const bookingSlots = pgTable(
  "booking_slots",
  {
    id: uuidPrimaryKey(),
    locationId: uuid("location_id")
      .notNull()
      .references(() => serviceLocations.id, { onDelete: "cascade" }),
    slotDate: text("slot_date").notNull(),
    slotTime: varchar("slot_time", { length: 20 }).notNull(),
    capacity: integer("capacity").notNull().default(4),
    bookedCount: integer("booked_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("booking_slots_unique_key").on(t.locationId, t.slotDate, t.slotTime),
    index("booking_slots_date_idx").on(t.slotDate),
  ],
);

/* ==========================================================================
   Money movement
   ========================================================================== */

export const payments = pgTable(
  "payments",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 40 }).notNull().default("razorpay"),
    providerOrderId: varchar("provider_order_id", { length: 80 }),
    providerPaymentId: varchar("provider_payment_id", { length: 80 }),
    providerSignature: text("provider_signature"),
    amountMinor: integer("amount_minor").notNull(),
    currency: varchar("currency", { length: 8 }).notNull().default("INR"),
    status: paymentStatus("status").notNull().default("pending"),
    method: paymentMethod("method").notNull().default("online"),
    idempotencyKey: varchar("idempotency_key", { length: 120 }),
    failureReason: text("failure_reason"),
    receiptNumber: varchar("receipt_number", { length: 40 }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("payments_booking_key").on(t.bookingId),
    uniqueIndex("payments_provider_order_key").on(t.providerOrderId),
    uniqueIndex("payments_idempotency_key").on(t.idempotencyKey),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    paymentId: uuid("payment_id").references(() => payments.id, {
      onDelete: "set null",
    }),
    amountMinor: integer("amount_minor").notNull(),
    reason: text("reason"),
    status: refundStatus("status").notNull().default("requested"),
    providerRefundId: varchar("provider_refund_id", { length: 80 }),
    requestedBy: uuid("requested_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    processedBy: uuid("processed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("refunds_booking_idx").on(t.bookingId),
    index("refunds_status_idx").on(t.status),
  ],
);

export const commissions = pgTable(
  "commissions",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    grossAmountMinor: integer("gross_amount_minor").notNull(),
    commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull(),
    commissionMinor: integer("commission_minor").notNull(),
    netAmountMinor: integer("net_amount_minor").notNull(),
    status: contentStatus("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("commissions_booking_professional_key").on(t.bookingId, t.professionalId),
  ],
);

export const payouts = pgTable(
  "payouts",
  {
    id: uuidPrimaryKey(),
    professionalId: uuid("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    commissionId: uuid("commission_id").references(() => commissions.id, {
      onDelete: "set null",
    }),
    amountMinor: integer("amount_minor").notNull(),
    status: contentStatus("status").notNull().default("draft"),
    reference: varchar("reference", { length: 40 }),
    method: varchar("method", { length: 40 }),
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    processedBy: uuid("processed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("payouts_professional_idx").on(t.professionalId),
    index("payouts_status_idx").on(t.status),
  ],
);

/* ==========================================================================
   Engagement
   ========================================================================== */

export const reviews = pgTable(
  "reviews",
  {
    id: uuidPrimaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    professionalId: uuid("professional_id").references(() => professionals.id, {
      onDelete: "set null",
    }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: varchar("title", { length: 160 }),
    comment: text("comment"),
    isVerified: boolean("is_verified").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    adminResponse: text("admin_response"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("reviews_booking_key").on(t.bookingId),
    index("reviews_service_idx").on(t.serviceId),
    index("reviews_professional_idx").on(t.professionalId),
  ],
);

export const coupons = pgTable(
  "coupons",
  {
    id: uuidPrimaryKey(),
    code: varchar("code", { length: 40 }).notNull(),
    description: text("description"),
    discountType: varchar("discount_type", { length: 20 }).notNull().default("percentage"),
    discountValue: integer("discount_value").notNull(),
    maxDiscountMinor: integer("max_discount_minor"),
    minOrderMinor: integer("min_order_minor").notNull().default(0),
    usageLimit: integer("usage_limit"),
    usageCount: integer("usage_count").notNull().default(0),
    perCustomerLimit: integer("per_customer_limit").notNull().default(1),
    validFrom: timestamp("valid_from", { withTimezone: true }).notNull(),
    validTo: timestamp("valid_to", { withTimezone: true }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("coupons_code_key").on(t.code),
    index("coupons_validity_idx").on(t.isActive, t.validFrom, t.validTo),
  ],
);

export const couponRedemptions = pgTable(
  "coupon_redemptions",
  {
    id: uuidPrimaryKey(),
    couponId: uuid("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    discountMinor: integer("discount_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("coupon_redemptions_coupon_idx").on(t.couponId),
    index("coupon_redemptions_customer_idx").on(t.customerId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuidPrimaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    channel: notificationChannel("channel").notNull().default("in_app"),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    actionUrl: text("action_url"),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "cascade",
    }),
    isRead: boolean("is_read").notNull().default(false),
    providerMessageId: varchar("provider_message_id", { length: 120 }),
    deliveryStatus: varchar("delivery_status", { length: 30 }).notNull().default("queued"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_profile_idx").on(t.profileId, t.isRead),
  ],
);

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuidPrimaryKey(),
    reference: varchar("reference", { length: 24 }).notNull(),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    professionalId: uuid("professional_id").references(() => professionals.id, {
      onDelete: "set null",
    }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    subject: varchar("subject", { length: 200 }).notNull(),
    category: varchar("category", { length: 60 }).notNull().default("general"),
    priority: ticketPriority("priority").notNull().default("normal"),
    status: ticketStatus("status").notNull().default("open"),
    assignedTo: uuid("assigned_to").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("support_tickets_reference_key").on(t.reference),
    index("support_tickets_status_idx").on(t.status),
  ],
);

export const supportMessages = pgTable(
  "support_messages",
  {
    id: serial("id").primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    isInternal: boolean("is_internal").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("support_messages_ticket_idx").on(t.ticketId),
  ],
);

/* ==========================================================================
   Content & platform
   ========================================================================== */

export const customerAddresses = pgTable(
  "customer_addresses",
  {
    id: uuidPrimaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 40 }).notNull().default("Home"),
    contactName: varchar("contact_name", { length: 120 }).notNull(),
    contactPhone: varchar("contact_phone", { length: 20 }).notNull(),
    line1: varchar("line1", { length: 240 }).notNull(),
    line2: varchar("line2", { length: 240 }),
    landmark: varchar("landmark", { length: 160 }),
    areaName: varchar("area_name", { length: 140 }),
    city: varchar("city", { length: 120 }).notNull(),
    state: varchar("state", { length: 120 }).notNull(),
    pinCode: varchar("pin_code", { length: 10 }).notNull(),
    locationId: uuid("location_id").references(() => serviceLocations.id, {
      onDelete: "set null",
    }),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("customer_addresses_customer_idx").on(t.customerId),
  ],
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuidPrimaryKey(),
    slug: varchar("slug", { length: 160 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    excerpt: varchar("excerpt", { length: 320 }),
    body: text("body").notNull().default(""),
    authorName: varchar("author_name", { length: 120 }).notNull().default("Nivaas Editorial"),
    status: contentStatus("status").notNull().default("published"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("blog_posts_slug_key").on(t.slug)],
);

export const testimonials = pgTable("testimonials", {
  id: uuidPrimaryKey(),
  customerName: varchar("customer_name", { length: 160 }).notNull(),
  cityOrService: varchar("city_or_service", { length: 160 }),
  quote: text("quote").notNull(),
  rating: integer("rating").notNull().default(5),
  status: contentStatus("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const homepageSections = pgTable(
  "homepage_sections",
  {
    id: uuidPrimaryKey(),
    sectionKey: varchar("section_key", { length: 80 }).notNull(),
    title: varchar("title", { length: 200 }),
    subtitle: varchar("subtitle", { length: 400 }),
    body: text("body"),
    imageUrl: text("image_url"),
    ctaLabel: varchar("cta_label", { length: 60 }),
    ctaHref: text("cta_href"),
    settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
    displayOrder: integer("display_order").notNull().default(0),
    isEnabled: boolean("is_enabled").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("homepage_sections_key_unique").on(t.sectionKey),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuidPrimaryKey(),
    label: varchar("label", { length: 160 }),
    url: text("url").notNull(),
    storagePath: text("storage_path"),
    mimeType: varchar("mime_type", { length: 80 }),
    width: integer("width"),
    height: integer("height"),
    sizeBytes: integer("size_bytes"),
    altText: varchar("alt_text", { length: 240 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("media_assets_label_idx").on(t.label),
  ],
);

export const platformSettings = pgTable(
  "platform_settings",
  {
    key: varchar("key", { length: 80 }).primaryKey(),
    value: jsonb("value").notNull(),
    category: varchar("category", { length: 60 }).notNull().default("general"),
    description: text("description"),
    updatedBy: uuid("updated_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    actorRole: varchar("actor_role", { length: 30 }),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 60 }).notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_actor_idx").on(t.actorId),
  ],
);

/* ==========================================================================
   Helpers
   ========================================================================== */

function uuidPrimaryKey() {
  return uuid("id").primaryKey().defaultRandom();
}
