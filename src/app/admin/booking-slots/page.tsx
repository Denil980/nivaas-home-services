import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { BookingSlotsManager } from "@/components/admin/booking-slots-manager";
import { db } from "@/db";
import { bookingSlots, serviceLocations } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking Slots",
};

export default async function AdminBookingSlotsPage() {
  const [slots, locations] = await Promise.all([
    db
      .select({
        id: bookingSlots.id,
        locationId: bookingSlots.locationId,
        city: serviceLocations.city,
        slotDate: bookingSlots.slotDate,
        slotTime: bookingSlots.slotTime,
        capacity: bookingSlots.capacity,
        bookedCount: bookingSlots.bookedCount,
        isActive: bookingSlots.isActive,
      })
      .from(bookingSlots)
      .innerJoin(serviceLocations, eq(serviceLocations.id, bookingSlots.locationId))
      .orderBy(desc(bookingSlots.slotDate), asc(bookingSlots.slotTime))
      .limit(300),
    db
      .select({ id: serviceLocations.id, city: serviceLocations.city })
      .from(serviceLocations)
      .orderBy(asc(serviceLocations.displayOrder)),
  ]);

  return <BookingSlotsManager slots={slots} locations={locations} />;
}
