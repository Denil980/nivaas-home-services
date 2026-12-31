"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ServiceLocationSummary } from "@/lib/types";

export interface HeroShortcut {
  label: string;
  href: string;
}

export function Hero({
  title,
  subtitle,
  body,
  imageUrl,
  locations,
  shortcuts,
}: {
  title: string;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  locations: ServiceLocationSummary[];
  shortcuts: HeroShortcut[];
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [location, setLocation] = React.useState(locations[0]?.slug ?? "");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location) params.set("location", location);
    router.push(`/services${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <section className="relative overflow-hidden border-b border-brand-800/40 bg-green-fade-hero text-white">
      {/* Editorial split layout */}
      <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-20">
        <div className="max-w-xl">
          <p className="eyebrow !text-brand-200">Home services, done properly</p>
          <h1 className="mt-4 font-heading text-[2rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-white sm:text-[2.5rem] lg:text-[3rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 max-w-lg text-[1.0625rem] leading-relaxed text-white/85">
              {subtitle}
            </p>
          ) : null}
          {body ? (
            <p className="mt-3 max-w-lg text-[0.9375rem] leading-relaxed text-white/75">
              {body}
            </p>
          ) : null}

          {/* Search */}
          <form
            onSubmit={submit}
            role="search"
            className="glass-card mt-8 rounded-[var(--radius-lg)] p-2.5 text-ink-900 transition-all duration-200 hover:shadow-lg focus-within:border-brand-300 focus-within:shadow-lg"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <label htmlFor="hero-location" className="sr-only">
                  Your city
                </label>
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-brand-600"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <Select
                  id="hero-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="border-transparent bg-canvas-2 pl-9 text-[0.875rem] font-medium !text-ink-900 hover:border-line-strong"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.slug}>
                      {loc.city}, {loc.state}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="relative flex-1">
                <label htmlFor="hero-query" className="sr-only">
                  Search services
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <Input
                  id="hero-query"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What needs fixing?"
                  className="h-11 border-transparent bg-canvas-2 pl-9"
                />
              </div>

              <Button type="submit" size="lg" className="sm:w-auto">
                Search
              </Button>
            </div>
          </form>

          {/* Popular shortcuts */}
          {shortcuts.length ? (
            <div className="mt-5">
              <p className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-brand-200">
                Popular
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {shortcuts.map((s) => (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      className={cn(
                        "inline-flex h-9 items-center rounded-[var(--radius-sm)] border border-white/25 bg-white/15 backdrop-blur-md px-3.5",
                        "text-[0.8125rem] font-medium text-white/95",
                        "transition-[border-color,color,background-color] duration-150",
                        "hover:border-white hover:bg-white hover:text-brand-900",
                      )}
                    >
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Hero photograph */}
        <div className="group relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-xl)] border border-white/15 bg-brand-800 shadow-lg transition-shadow duration-300 group-hover:shadow-xl sm:aspect-[16/11] lg:aspect-[4/3.4]">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt="A Nivaas service professional cleaning the kitchen counter of a modern apartment"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              />
            ) : null}
          </div>

          {/* Floating proof card */}
          <div className="glass-card absolute -bottom-4 left-4 hidden max-w-[15rem] rounded-[var(--radius-md)] p-3.5 transition-transform duration-300 ease-out group-hover:-translate-y-1 sm:block lg:-left-6">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-brand-50 text-brand-700">
                <ShieldCheck className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <p className="text-[0.8125rem] font-semibold text-ink-900">
                Verified professionals
              </p>
            </div>
            <p className="mt-1.5 text-[0.75rem] leading-relaxed text-ink-500">
              Identity documents are checked before any professional receives
              a booking.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
