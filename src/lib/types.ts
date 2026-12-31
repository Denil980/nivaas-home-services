export type BookingStatus =
  | "pending_confirmation"
  | "confirmed"
  | "assigned"
  | "on_the_way"
  | "arrived"
  | "in_progress"
  | "completed"
  | "cancelled";

export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "partially_refunded"
  | "refunded";

export type PaymentMethod = "online" | "cash_after_service";

export type PricingModel = "fixed" | "starting_from" | "inspection" | "quotation";

export type UserRole =
  | "customer"
  | "professional"
  | "support"
  | "operations"
  | "admin"
  | "super_admin";

export interface CategorySummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  displayOrder: number;
  serviceCount: number;
}

export interface ServiceSummary {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  pricingModel: PricingModel;
  basePriceMinor: number;
  maxPriceMinor: number | null;
  durationMinutes: number;
  imageUrl: string | null;
  ratingAverage: number;
  ratingCount: number;
  isPopular: boolean;
  displayOrder: number;
}

export interface ServiceDetail extends ServiceSummary {
  description: string | null;
  gallery: string[];
  inclusions: string[];
  exclusions: string[];
  instructions: string[];
  faqs: { question: string; answer: string }[];
  metaTitle: string | null;
  metaDescription: string | null;
  packages: ServicePackage[];
  addons: ServiceAddon[];
  relatedServices: ServiceSummary[];
  availableInLocation: boolean;
}

export interface ServicePackage {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  originalPriceMinor: number | null;
  durationMinutes: number | null;
  inclusions: string[];
  isRecommended: boolean;
}

export interface ServiceAddon {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  durationMinutes: number;
}

export interface ServiceLocationSummary {
  id: string;
  slug: string;
  city: string;
  state: string;
  isActive: boolean;
  displayOrder: number;
}

export interface ServiceAreaSummary {
  id: string;
  locationId: string;
  name: string;
  pinCodes: string[];
  isServiceable: boolean;
}

export interface ReviewSummary {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  customerName: string;
  serviceName: string;
  isVerified: boolean;
  createdAt: string;
}

export interface HomeSection {
  sectionKey: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  settings: Record<string, unknown>;
}

export interface PlatformConfig {
  brandName: string;
  brandTagline: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  taxPercent: number;
  cashAfterServiceEnabled: boolean;
  onlinePaymentEnabled: boolean;
  cancellationWindowHours: number;
}

export interface BookingSummary {
  id: string;
  reference: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalMinor: number;
  scheduledDate: string;
  scheduledSlot: string;
  serviceNames: string[];
  categoryName: string | null;
  addressLine: string;
  city: string;
  createdAt: string;
}

export interface BookingTimelineEntry {
  id: number;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actorRole: string | null;
  note: string | null;
  createdAt: string;
}

export interface BookingDetail extends BookingSummary {
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  locationId: string | null;
  serviceAreaId: string | null;
  addressSnapshot: {
    line1: string;
    line2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    pinCode: string;
    contactName: string;
    contactPhone: string;
  };
  subtotalMinor: number;
  addonsTotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  couponCode: string | null;
  notes: string | null;
  internalNotes: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  completedAt: string | null;
  items: {
    id: string;
    serviceName: string;
    serviceId: string;
    pricingModel: PricingModel;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    durationMinutes: number;
    addons: { id: string; name: string; priceMinor: number }[];
  }[];
  timeline: BookingTimelineEntry[];
  professional: {
    id: string;
    name: string;
    phone: string;
    ratingAverage: number;
    ratingCount: number;
  } | null;
  payment: {
    id: string;
    status: PaymentStatus;
    method: PaymentMethod;
    amountMinor: number;
    receiptNumber: string | null;
    provider: string;
    paidAt: string | null;
  } | null;
  refund: {
    id: string;
    amountMinor: number;
    status: string;
    reason: string | null;
    createdAt: string;
  } | null;
}

export interface AvailableSlot {
  date: string;
  label: string;
  slots: { time: string; label: string; available: boolean; remaining: number }[];
}

export interface AdminMetrics {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenueMinor: number;
  pendingPaymentsMinor: number;
  refundsMinor: number;
  activeProfessionals: number;
  pendingProfessionals: number;
  totalCustomers: number;
  newCustomersThisMonth: number;
  openTickets: number;
}

export interface AdminBookingRow {
  id: string;
  reference: string;
  customerName: string;
  serviceName: string;
  city: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalMinor: number;
  scheduledDate: string;
  createdAt: string;
}

export interface ProfessionalJob {
  id: string;
  bookingId: string;
  reference: string;
  status: BookingStatus;
  serviceName: string;
  categoryName: string | null;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  pinCode: string;
  scheduledDate: string;
  scheduledSlot: string;
  totalMinor: number;
  commissionMinor: number | null;
  assignmentStatus: "offered" | "accepted" | "declined" | "revoked";
  createdAt: string;
}

export interface EarningsSummary {
  grossMinor: number;
  commissionMinor: number;
  netMinor: number;
  completedJobs: number;
  pendingPayoutMinor: number;
  paidOutMinor: number;
}
