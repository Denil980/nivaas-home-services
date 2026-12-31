"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { ServiceLocationSummary } from "@/lib/types";

export function PartnerApplyForm({
  locations,
}: {
  locations: ServiceLocationSummary[];
}) {
  const { toast } = useToast();
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [locationId, setLocationId] = React.useState(locations[0]?.id ?? "");
  const [experienceYears, setExperienceYears] = React.useState("2");
  const [idDocumentType, setIdDocumentType] = React.useState("Aadhaar");
  const [idNumber, setIdNumber] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/partner/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          locationId,
          experienceYears: Number(experienceYears) || 0,
          idDocumentType,
          idNumber,
          bio,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to submit application.");
        return;
      }

      setSubmitted(true);
      toast({
        title: "Partner application submitted",
        description: "Your request is now pending review by our admin team.",
        tone: "success",
      });
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success-600" />
          <div>
            <h2 className="font-heading text-[1.25rem] font-semibold text-ink-900">
              Application received
            </h2>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-600">
              Thank you, <strong>{fullName}</strong>. Your partner application
              is now in the <strong>Pending review</strong> queue. Once approved
              by our operations team, you will start receiving bookings.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="mt-5"
              onClick={() => {
                setSubmitted(false);
                setFullName("");
                setPhone("");
                setEmail("");
                setIdNumber("");
                setBio("");
              }}
            >
              Submit another application
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 space-y-5"
    >
      <div>
        <h2 className="font-heading text-[1.25rem] font-semibold text-ink-900">
          Apply to join as a service professional
        </h2>
        <p className="mt-1 text-[0.875rem] text-ink-500">
          Fill in your details below. Applications appear in the Admin Console
          for verification and approval.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="partner-name"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            Full name
          </label>
          <Input
            id="partner-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Suresh Kumar"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="partner-phone"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            Mobile number
          </label>
          <Input
            id="partner-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919876543210"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="partner-email"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            Email address (optional)
          </label>
          <Input
            id="partner-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="suresh@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="partner-city"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            Operating city
          </label>
          <Select
            id="partner-city"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="h-10 text-[0.875rem]"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.city}, {loc.state}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="partner-exp"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            Years of experience
          </label>
          <Input
            id="partner-exp"
            type="number"
            min={0}
            max={60}
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="partner-id-type"
            className="block text-[0.875rem] font-medium text-ink-800"
          >
            ID document (optional)
          </label>
          <div className="flex gap-2">
            <div className="w-32 shrink-0">
              <Select
                id="partner-id-type"
                value={idDocumentType}
                onChange={(e) => setIdDocumentType(e.target.value)}
                className="h-10 text-[0.875rem]"
              >
                <option value="Aadhaar">Aadhaar</option>
                <option value="PAN">PAN</option>
                <option value="Driving License">DL</option>
              </Select>
            </div>
            <Input
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="Document number"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="partner-bio"
          className="block text-[0.875rem] font-medium text-ink-800"
        >
          Skills, trade & work background
        </label>
        <Textarea
          id="partner-bio"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="e.g. Certified split & window AC technician with 5 years experience in gas refilling and PCB repair."
          required
        />
      </div>

      {error ? (
        <p className="rounded-[var(--radius-md)] border border-danger-50 bg-danger-50/40 px-3 py-2 text-[0.875rem] text-danger-600">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={loading}>
        {loading ? "Submitting application..." : "Submit job application"}
      </Button>
    </form>
  );
}
