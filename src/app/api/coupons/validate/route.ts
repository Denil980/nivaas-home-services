import { NextResponse } from "next/server";
import { z } from "zod";
import { getValidCoupon } from "@/server/services-repo";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotalMinor: z.number().int().min(0),
});

export async function POST(request: Request) {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, message: "Enter a coupon code to check." },
        { status: 400 },
      );
    }

    const { code, subtotalMinor } = parsed.data;
    const coupon = await getValidCoupon(code, subtotalMinor);

    if (!coupon) {
      return NextResponse.json({
        valid: false,
        message:
          "This coupon is not valid for this order. Check the code, minimum order value and validity window.",
      });
    }

    let discountMinor =
      coupon.discountType === "percentage"
        ? Math.round((subtotalMinor * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscountMinor) {
      discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
    }
    discountMinor = Math.min(discountMinor, subtotalMinor);

    return NextResponse.json({
      valid: true,
      discountMinor,
      message: `${coupon.code} applied. You saved ${formatINR(discountMinor)}.`,
    });
  } catch {
    return NextResponse.json(
      { valid: false, message: "We could not check that coupon right now." },
      { status: 500 },
    );
  }
}
