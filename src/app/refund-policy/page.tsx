import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "How refunds are handled for Nivaas home service bookings.",
};

export default async function RefundPolicyPage() {
  return (
    <InfoPageShell
      eyebrow="Legal & Policies"
      title="Refund Policy"
      description="Transparent guidelines for refunds on cancelled or undelivered services."
    >
      <div className="max-w-3xl space-y-6 rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 text-[0.9375rem] leading-relaxed text-ink-700">
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Full refunds
          </h2>
          <p className="mt-2">
            If a prepaid service is cancelled within the free cancellation
            window or could not be fulfilled by our team, 100% of the service
            amount is refunded.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Cash after service
          </h2>
          <p className="mt-2">
            For bookings placed with Cash after service, no amount is collected
            before work is completed.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Processing timelines
          </h2>
          <p className="mt-2">
            Approved online refunds are initiated back to your original payment
            method and typically reflect within 5–7 business days depending on
            your bank.
          </p>
        </div>
        <div className="pt-2">
          <Button variant="secondary" asChild>
            <Link href="/contact">Need help with a refund?</Link>
          </Button>
        </div>
      </div>
    </InfoPageShell>
  );
}
