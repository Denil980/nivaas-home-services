"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ServiceLocationSummary } from "@/lib/types";

const NAV_LINKS = [
  { label: "Services", href: "/services" },
  { label: "Packages", href: "/services?view=packages" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Support", href: "/contact" },
];

export function SiteHeader({
  locations,
  activeLocation,
  cartCount = 0,
}: {
  locations: ServiceLocationSummary[];
  activeLocation?: string | null;
  cartCount?: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [locationOpen, setLocationOpen] = React.useState(false);
  const [query, setQuery] = React.useState(
    searchParams.get("q") ?? "",
  );
  const [sessionUser, setSessionUser] = React.useState<{
    userId: string;
    fullName: string;
    role: string;
  } | null>(null);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<
    {
      id: string;
      title: string;
      body: string;
      actionUrl: string | null;
      isRead: boolean;
      createdAt: string;
    }[]
  >([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const locationRef = React.useRef<HTMLDivElement>(null);
  const notifRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { user?: { userId: string; fullName: string; role: string } | null }) => {
        if (!cancelled) {
          const u = data.user ?? null;
          setSessionUser(u);
          if (u) {
            fetch("/api/customer/notifications")
              .then((r) => r.json())
              .then(
                (n: {
                  notifications?: {
                    id: string;
                    title: string;
                    body: string;
                    actionUrl: string | null;
                    isRead: boolean;
                    createdAt: string;
                  }[];
                  unreadCount?: number;
                }) => {
                  if (!cancelled) {
                    setNotifications(n.notifications ?? []);
                    setUnreadCount(n.unreadCount ?? 0);
                  }
                },
              )
              .catch(() => {});
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function markNotificationRead(id?: string) {
    try {
      await fetch("/api/customer/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { all: true }),
      });
      setNotifications((prev) =>
        prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => (id ? Math.max(0, prev - 1) : 0));
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSessionUser(null);
    setMobileOpen(false);
    router.push("/login");
    router.refresh();
  }

  const profileHref =
    sessionUser &&
    ["admin", "super_admin", "operations", "support"].includes(sessionUser.role)
      ? "/admin"
      : "/dashboard/profile";

  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        locationRef.current &&
        !locationRef.current.contains(event.target as Node)
      ) {
        setLocationOpen(false);
      }
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/services?q=${encodeURIComponent(trimmed)}` : "/services");
    setMobileOpen(false);
  };

  const selectLocation = (slug: string) => {
    setLocationOpen(false);
    const params = new URLSearchParams(searchParams.toString());
    params.set("location", slug);
    router.push(`/services?${params.toString()}`);
  };

  const currentLocation =
    locations.find((l) => l.slug === activeLocation) ?? locations[0];

  return (
    <header className="sticky top-0 z-40 border-b border-brand-200/60 bg-white/75 backdrop-blur-xl supports-[backdrop-filter]:bg-white/72 shadow-[0_4px_24px_-6px_rgba(13,44,35,0.1)]">
      {/* Utility strip with dark-to-light green fade */}
      <div className="hidden border-b border-white/15 bg-green-fade-bar text-white/90 lg:block">
        <div className="container-page flex h-9 items-center justify-between text-[0.75rem]">
          <p>
            Operates in {locations.length} cities · Support available 8:00 AM –
            8:00 PM
          </p>
          <div className="flex items-center gap-5">
            <Link
              href="/partner"
              className="transition-colors duration-150 hover:text-white"
            >
              Become a Partner
            </Link>
            <Link
              href="/help"
              className="transition-colors duration-150 hover:text-white"
            >
              Help Centre
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page">
        <div className="flex h-16 items-center gap-4 lg:h-[4.5rem] lg:gap-6">
          <Link
            href="/"
            className="shrink-0 rounded-[var(--radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
            aria-label="Nivaas home"
          >
            <BrandLogo />
          </Link>

          {/* Location selector */}
          <div className="relative hidden lg:block" ref={locationRef}>
            <button
              type="button"
              onClick={() => setLocationOpen((v) => !v)}
              aria-expanded={locationOpen}
              aria-haspopup="listbox"
              className={cn(
                "inline-flex h-11 max-w-[13rem] items-center gap-2 rounded-[var(--radius-md)] border px-3",
                "text-[0.875rem] font-medium text-ink-700 transition-colors duration-150",
                "hover:border-line-strong hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                locationOpen ? "border-brand-300 bg-brand-50/60" : "border-line-strong",
              )}
            >
              <MapPin
                className="size-4 shrink-0 text-brand-600"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span className="truncate">
                {currentLocation?.city ?? "Select city"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 text-ink-400 transition-transform duration-200",
                  locationOpen && "rotate-180",
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

            {locationOpen ? (
              <div
                role="listbox"
                className={cn(
                  "absolute left-0 top-[calc(100%+8px)] z-50 w-72 origin-top-left",
                  "animate-[toast-in_160ms_cubic-bezier(0.25,1,0.5,1)]",
                  "overflow-hidden rounded-[var(--radius-md)] border border-line bg-white shadow-lg",
                )}
              >
                <p className="border-b border-line px-3.5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-400">
                  Choose your city
                </p>
                <ul className="max-h-72 overflow-y-auto py-1">
                  {locations.map((loc) => (
                    <li key={loc.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={loc.slug === currentLocation?.slug}
                        onClick={() => selectLocation(loc.slug)}
                        className={cn(
                          "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[0.875rem]",
                          "transition-colors duration-150 hover:bg-canvas-2",
                          loc.slug === currentLocation?.slug &&
                            "bg-brand-50/70 font-semibold text-brand-700",
                        )}
                      >
                        <span>{loc.city}</span>
                        <span className="text-[0.75rem] text-ink-400">
                          {loc.state}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {/* Desktop search */}
          <form onSubmit={submitSearch} className="hidden flex-1 md:block" role="search">
            <label htmlFor="site-search" className="sr-only">
              Search services
            </label>
            <Input
              id="site-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for AC repair, deep cleaning, plumbing…"
              className="h-11 rounded-[var(--radius-md)] bg-canvas-2"
              icon={<Search />}
            />
          </form>

          {/* Desktop actions */}
          <div className="ml-auto hidden items-center gap-1 lg:flex">
            <Link
              href="/services"
              className="rounded-[var(--radius-sm)] px-3 py-2 text-[0.875rem] font-medium text-ink-700 transition-colors duration-150 hover:bg-canvas-2 hover:text-ink-900"
            >
              {NAV_LINKS[0].label}
            </Link>
            <Link
              href="/#how-it-works"
              className="rounded-[var(--radius-sm)] px-3 py-2 text-[0.875rem] font-medium text-ink-700 transition-colors duration-150 hover:bg-canvas-2 hover:text-ink-900"
            >
              {NAV_LINKS[2].label}
            </Link>
            <Link href="/partner">
              <Button variant="secondary" size="md">
                Become a Partner
              </Button>
            </Link>
            <Link
              href="/dashboard/bookings"
              className="relative inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-700 transition-colors duration-150 hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <ShoppingBag className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
              <span className="sr-only">Booking cart</span>
              {cartCount > 0 ? (
                <span className="absolute right-1 top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-brand-700 px-1 text-[0.625rem] font-bold text-white">
                  {cartCount}
                </span>
              ) : null}
            </Link>
            {sessionUser ? (
              <div className="flex items-center gap-1.5">
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    className="relative inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-700 transition-colors duration-150 hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <Bell className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
                    {unreadCount > 0 ? (
                      <span className="absolute right-1 top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-brand-700 px-1 text-[0.625rem] font-bold text-white">
                        {unreadCount}
                      </span>
                    ) : null}
                  </button>

                  {notifOpen ? (
                    <div
                      role="region"
                      aria-label="Notifications"
                      className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[var(--radius-xl)] border border-line bg-white shadow-[0_24px_56px_-12px_rgba(13,44,35,0.3)] ring-1 ring-ink-900/5"
                    >
                      <div className="flex items-center justify-between border-b border-line bg-canvas-2/80 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <p className="font-heading text-[0.875rem] font-bold text-ink-900">
                            Notifications
                          </p>
                          {unreadCount > 0 ? (
                            <span className="inline-flex items-center rounded-full bg-brand-700 px-2 py-0.5 text-[0.6875rem] font-bold text-white">
                              {unreadCount} new
                            </span>
                          ) : null}
                        </div>
                        {unreadCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => void markNotificationRead()}
                            className="text-[0.75rem] font-semibold text-brand-700 transition-colors hover:text-brand-800 hover:underline"
                          >
                            Mark all read
                          </button>
                        ) : null}
                      </div>

                      {notifications.length > 0 ? (
                        <ul className="max-h-80 divide-y divide-line overflow-y-auto bg-white">
                          {notifications.map((n) => {
                            const isRejected = /reject|cancel/i.test(n.title);
                            const isConfirmed = /confirm/i.test(n.title);
                            return (
                              <li key={n.id}>
                                <Link
                                  href={n.actionUrl ?? "/dashboard/bookings"}
                                  onClick={() => {
                                    if (!n.isRead) void markNotificationRead(n.id);
                                    setNotifOpen(false);
                                  }}
                                  className={cn(
                                    "flex items-start gap-3 px-4 py-3.5 transition-colors",
                                    n.isRead
                                      ? "bg-white hover:bg-canvas-2/70"
                                      : "bg-brand-50 hover:bg-brand-100/70",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full",
                                      isRejected
                                        ? "bg-danger-50 text-danger-600"
                                        : isConfirmed
                                          ? "bg-brand-100 text-brand-700"
                                          : "bg-canvas-2 text-brand-700",
                                    )}
                                    aria-hidden="true"
                                  >
                                    {isRejected ? (
                                      <XCircle className="size-4" strokeWidth={2} />
                                    ) : isConfirmed ? (
                                      <CheckCircle2 className="size-4" strokeWidth={2} />
                                    ) : (
                                      <Bell className="size-4" strokeWidth={2} />
                                    )}
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-[0.8125rem] font-semibold leading-snug text-ink-900">
                                        {n.title}
                                      </p>
                                      {!n.isRead ? (
                                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-700" />
                                      ) : null}
                                    </div>
                                    <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-600">
                                      {n.body}
                                    </p>
                                    <p className="mt-1.5 text-[0.6875rem] font-medium text-ink-400">
                                      {new Date(n.createdAt).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                      })}{" "}
                                      · View booking &rarr;
                                    </p>
                                  </div>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <div className="bg-white px-4 py-8 text-center">
                          <Bell className="mx-auto size-6 text-ink-300" strokeWidth={1.6} />
                          <p className="mt-2 text-[0.8125rem] font-medium text-ink-500">
                            No notifications yet.
                          </p>
                        </div>
                      )}

                      <div className="border-t border-line bg-canvas-2/60 px-4 py-2.5 text-center">
                        <Link
                          href="/dashboard/bookings"
                          onClick={() => setNotifOpen(false)}
                          className="text-[0.75rem] font-semibold text-brand-700 transition-colors hover:text-brand-800 hover:underline"
                        >
                          View all bookings &rarr;
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>

                <Link
                  href={profileHref}
                  className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] px-3 text-[0.875rem] font-semibold text-ink-900 transition-colors duration-150 hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  title={sessionUser.fullName}
                >
                  <span className="inline-flex size-7 items-center justify-center rounded-full bg-brand-700 text-[0.75rem] font-bold text-white">
                    {sessionUser.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[8rem] truncate">
                    {sessionUser.fullName.split(" ")[0]}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 text-[0.8125rem] font-medium text-ink-600 transition-colors duration-150 hover:bg-canvas-2 hover:text-danger-600"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] px-3 text-[0.875rem] font-semibold text-ink-900 transition-colors duration-150 hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <UserRound className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile actions */}
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            <Link
              href="/dashboard/bookings"
              className="relative inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-700"
              aria-label="Booking cart"
            >
              <ShoppingBag className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="absolute right-1 top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-brand-700 px-1 text-[0.625rem] font-bold text-white">
                  {cartCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-900 transition-colors duration-150 hover:bg-canvas-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer (portaled to body so header backdrop-blur never clips fixed positioning) */}
      {mobileOpen && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-50 lg:hidden">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px]"
              />
              <div className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col bg-white shadow-xl">
                <div className="flex h-16 items-center justify-between border-b border-line px-4">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-500 hover:bg-canvas-2"
                    aria-label="Close menu"
                  >
                    <X className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
                  <form onSubmit={submitSearch} role="search" className="mb-5">
                    <label htmlFor="mobile-search" className="sr-only">
                      Search services
                    </label>
                    <Input
                      id="mobile-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search services"
                      icon={<Search />}
                    />
                  </form>

                  <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Choose your city
                  </p>
                  <div className="mb-6 grid grid-cols-2 gap-2">
                    {locations.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          selectLocation(loc.slug);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-2.5 text-left text-[0.8125rem] font-medium transition-colors duration-150",
                          loc.slug === currentLocation?.slug
                            ? "border-brand-300 bg-brand-50 text-brand-700"
                            : "border-line-strong text-ink-700 hover:bg-canvas-2",
                        )}
                      >
                        <MapPin className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                        <span className="truncate">{loc.city}</span>
                      </button>
                    ))}
                  </div>

                  <nav className="space-y-1" aria-label="Mobile">
                    {NAV_LINKS.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-[var(--radius-sm)] px-3 py-2.5 text-[0.9375rem] font-medium text-ink-800 transition-colors duration-150 hover:bg-canvas-2"
                      >
                        {link.label}
                      </Link>
                    ))}
                    <Link
                      href="/partner"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-[var(--radius-sm)] px-3 py-2.5 text-[0.9375rem] font-medium text-ink-800 transition-colors duration-150 hover:bg-canvas-2"
                    >
                      Become a Partner
                    </Link>
                  </nav>
                </div>

                <div className="space-y-2 border-t border-line p-4">
                  {sessionUser ? (
                    <>
                      <Link href={profileHref} onClick={() => setMobileOpen(false)}>
                        <Button className="w-full" size="lg">
                          <UserRound className="size-[1.125rem]" aria-hidden="true" />
                          {sessionUser.fullName}
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full"
                        size="lg"
                        onClick={() => void handleLogout()}
                      >
                        <LogOut className="size-[1.125rem]" aria-hidden="true" />
                        Logout
                      </Button>
                    </>
                  ) : (
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full" size="lg">
                        <UserRound className="size-[1.125rem]" aria-hidden="true" />
                        Login or create account
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
