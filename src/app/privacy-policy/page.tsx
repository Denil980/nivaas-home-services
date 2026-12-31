import type { Metadata } from "next";
import { InfoPageShell } from "@/components/layout/info-page-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Nivaas collects, uses, and protects customer and booking information.",
};

export default async function PrivacyPolicyPage() {
  return (
    <InfoPageShell
      eyebrow="Legal & Policies"
      title="Privacy Policy"
      description="How we handle your contact details, service address, and booking records."
    >
      <div className="max-w-3xl space-y-6 rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 text-[0.9375rem] leading-relaxed text-ink-700">
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            Information we collect
          </h2>
          <p className="mt-2">
            When you book a service, we collect your name, phone number, email
            address, service address, and PIN code solely to schedule and
            deliver the requested visit.
          </p>
        </div>
        <div>
          <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
            How we use your data
          </h2>
          <p className="mt-2">
            Your details are shared only with the assigned professional and our
            city operations team for dispatch, arrival updates, and support.
          </p>
        </div>
      </div>
    </InfoPageShell>
  );
}
