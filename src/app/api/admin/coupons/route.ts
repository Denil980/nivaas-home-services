import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters.")
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - or _ only."),
  description: z.string().trim().max(300).optional(),
  discountType: z.enum(["percentage", "flat"]).default("percentage"),
  discountValue: z.coerce.number().int().min(1),
  maxDiscountMinor: z.coerce.number().int().min(0).nullable().optional(),
  minOrderMinor: z.coerce.number().int().min(0).default(0),
  usageLimit: z.coerce.number().int().min(1).nullable().optional(),
  perCustomerLimit: z.coerce.number().int().min(1).default(1),
  validTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid until date is required."),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createCouponSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid coupon details." },
        { status: 400 },
      );
    }

    const d = parsed.data;
    if (d.discountType === "percentage" && d.discountValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%." },
        { status: 400 },
      );
    }

    const [created] = await db
      .insert(coupons)
      .values({
        code: d.code.toUpperCase(),
        description: d.description || null,
        discountType: d.discountType,
        discountValue: d.discountValue,
        maxDiscountMinor: d.maxDiscountMinor ?? null,
        minOrderMinor: d.minOrderMinor,
        usageLimit: d.usageLimit ?? null,
        perCustomerLimit: d.perCustomerLimit,
        validFrom: new Date(),
        validTo: new Date(`${d.validTo}T23:59:59Z`),
        isActive: d.isActive,
      })
      .returning();

    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch (error) {
    console.error("Create coupon error:", error);
    return NextResponse.json(
      { error: "Unable to create coupon (code may already exist)." },
      { status: 500 },
    );
  }
}
