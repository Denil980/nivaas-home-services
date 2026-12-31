"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PinResult {
  serviceable: boolean;
  location?: { slug: string; city: string; state: string } | null;
  area?: { name: string };
  message?: string;
  error?: string;
}

export function PinChecker() {
  const [pin, setPin] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<PinResult | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(
        `/api/locations/check-pin?pin=${encodeURIComponent(pin.trim())}`,
      );
      const data = (await res.json()) as PinResult;
      setResult(data);
    } catch {
      setResult({
        serviceable: false,
        error: "Could not check PIN code right now. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8">
      <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
        Check serviceability by PIN code
      </h2>
      <p className="mt-1 text-[0.875rem] text-ink-500">
        Enter your 6-digit Indian PIN code to see if your area is covered.
      </p>

      <form onSubmit={handleCheck} className="mt-4 flex max-w-md gap-2">
        <Input
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="e.g. 560038"
          maxLength={6}
          inputMode="numeric"
          aria-label="6-digit PIN code"
        />
        <Button type="submit" disabled={loading}>
          <Search className="size-4" />
          {loading ? "Checking..." : "Check"}
        </Button>
      </form>

      {result ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-line bg-canvas-2 p-4 text-[0.875rem]">
          {result.serviceable && result.location ? (
            <>
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-600" />
              <div className="space-y-1">
                <p className="font-semibold text-ink-900">
                  Serviceable in {result.area?.name ? `${result.area.name}, ` : ""}
                  {result.location.city} ({result.location.state})
                </p>
                <Link
                  href={`/services?location=${result.location.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                >
                  <MapPin className="size-3.5" />
                  Browse services in {result.location.city} &rarr;
                </Link>
              </div>
            </>
          ) : (
            <>
              <XCircle className="mt-0.5 size-4 shrink-0 text-danger-600" />
              <p className="text-ink-700">
                {result.error ??
                  result.message ??
                  "This PIN code is not serviceable yet."}
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
