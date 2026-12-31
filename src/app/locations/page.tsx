import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { PinChecker } from "@/components/locations/pin-checker";
import { getServiceLocations } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Service Locations",
  description:
    "Explore cities served by Nivaas and check PIN code availability for your address.",
};

export default async function LocationsPage() {
  const locations = await getServiceLocations();

  return (
    <InfoPageShell
      eyebrow="Coverage"
      title="Service Locations"
      description="We currently operate across major Indian cities and expand neighbourhood by neighbourhood."
    >
      <div className="space-y-8">
        <PinChecker />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((loc) => (
            <Link
              key={loc.id}
              href={`/services?location=${loc.slug}`}
              className="group rounded-[var(--radius-lg)] border border-line bg-white p-6 transition-colors hover:border-brand-500"
            >
              <div className="flex items-center gap-2.5">
                <MapPin className="size-5 text-brand-700" strokeWidth={1.8} />
                <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900 group-hover:text-brand-700">
                  {loc.city}
                </h2>
              </div>
              <p className="mt-1 text-[0.875rem] text-ink-500">{loc.state}</p>
              <p className="mt-4 text-[0.875rem] font-semibold text-brand-700">
                View services in {loc.city} &rarr;
              </p>
            </Link>
          ))}
        </div>
      </div>
    </InfoPageShell>
  );
}
