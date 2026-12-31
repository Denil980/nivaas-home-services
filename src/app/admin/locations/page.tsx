import type { Metadata } from "next";
import { LocationsManager } from "@/components/admin/locations-manager";
import { getAdminLocations } from "@/server/admin-repo";
import { getAreasForLocation } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Locations",
};

export default async function AdminLocationsPage() {
  const locations = await getAdminLocations();

  const areasByLocation = await Promise.all(
    locations.map(async (location) => ({
      id: location.id,
      areas: await getAreasForLocation(location.id),
    })),
  );

  const combined = locations.map((loc) => ({
    id: loc.id,
    city: loc.city,
    state: loc.state,
    isActive: loc.isActive,
    displayOrder: loc.displayOrder,
    areas: areasByLocation.find((a) => a.id === loc.id)?.areas ?? [],
  }));

  return <LocationsManager locations={combined} />;
}
