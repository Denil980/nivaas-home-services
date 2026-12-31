import type { Metadata } from "next";
import { InfoPageShell } from "@/components/layout/info-page-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms governing the use of Nivaas home service bookings.",
};

export default async function TermsPage() {
  return (
    <InfoPageShell
      eyebrow="Legal & Policies"
      title="Terms and Conditions"
      description="Standard terms for booking home services through Nivaas."
    >
      <div className="max-w-3xl space-y-6 rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 text-[0.9375rem] leading-relaxed text-ink-700">
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Scope of service
          </h2>
          <p className="mt-2">
            Each service listing outlines what is included and excluded. Any
            additional spare parts or out-of-scope repairs require your prior
            approval before work proceeds.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Pricing and taxes
          </h2>
          <p className="mt-2">
            All prices are displayed upfront in Indian Rupees (INR). Final
            payable amounts are confirmed on the booking summary before
            checkout.
          </p>
        </div>
      </div>
    </InfoPageShell>
  );
}
