import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { AddonsManager } from "@/components/admin/addons-manager";
import { db } from "@/db";
import { serviceAddons, services } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Service Add-ons",
};

export default async function AdminAddonsPage() {
  const [addons, serviceRows] = await Promise.all([
    db
      .select({
        id: serviceAddons.id,
        serviceId: serviceAddons.serviceId,
        serviceName: services.name,
        name: serviceAddons.name,
        description: serviceAddons.description,
        priceMinor: serviceAddons.priceMinor,
        durationMinutes: serviceAddons.durationMinutes,
        isActive: serviceAddons.isActive,
        displayOrder: serviceAddons.displayOrder,
      })
      .from(serviceAddons)
      .innerJoin(services, eq(services.id, serviceAddons.serviceId))
      .orderBy(asc(services.name), asc(serviceAddons.displayOrder)),
    db
      .select({ id: services.id, name: services.name })
      .from(services)
      .orderBy(asc(services.name)),
  ]);

  return <AddonsManager addons={addons} services={serviceRows} />;
}
