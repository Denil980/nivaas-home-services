import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cancellation Policy",
  description: "Cancellation windows and charges for Nivaas home service bookings.",
};

export default async function CancellationPolicyPage() {
  return (
    <InfoPageShell
      eyebrow="Legal & Policies"
      title="Cancellation Policy"
      description="Clear rules on rescheduling or cancelling a confirmed home service visit."
    >
      <div className="max-w-3xl space-y-6 rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 text-[0.9375rem] leading-relaxed text-ink-700">
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Free cancellation window
          </h2>
          <p className="mt-2">
            You may reschedule or cancel a booking at no charge before the
            technician is dispatched for your confirmed time slot (as stated on
            each service page).
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Late cancellations & no-shows
          </h2>
          <p className="mt-2">
            Cancellations made after dispatch or when the professional has
            already arrived at your address may incur the stated inspection or
            visit fee.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Provider-side delays
          </h2>
          <p className="mt-2">
            If a professional cannot arrive within your confirmed window, you
            can cancel for a full refund or request an immediate re-dispatch at
            no extra cost.
          </p>
        </div>
        <div className="pt-2">
          <Button variant="secondary" asChild>
            <Link href="/services">Browse services</Link>
          </Button>
        </div>
      </div>
    </InfoPageShell>
  );
}
