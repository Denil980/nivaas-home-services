import { NextResponse } from "next/server";
import { isValidIndianPin } from "@/lib/utils";
import { resolvePinCode } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pin = (searchParams.get("pin") ?? "").trim();

  if (!isValidIndianPin(pin)) {
    return NextResponse.json(
      { serviceable: false, error: "Enter a valid 6-digit PIN code." },
      { status: 400 },
    );
  }

  const match = await resolvePinCode(pin);

  if (!match) {
    return NextResponse.json({
      serviceable: false,
      location: null,
      message:
        "We are not operating in this area yet. You can still continue with your booking and we will confirm availability.",
    });
  }

  return NextResponse.json({
    serviceable: match.area.isServiceable,
    location: {
      id: match.location.id,
      slug: match.location.slug,
      city: match.location.city,
      state: match.location.state,
    },
    area: { id: match.area.id, name: match.area.name },
  });
}
