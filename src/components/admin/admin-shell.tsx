"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileText,
  Headphones,
  Home,
  LayoutGrid,
  LogOut,
  MapPin,
  Menu,
  MessageSquareQuote,
  Settings,
  ShieldCheck,
  Ticket,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export interface AdminNavItem {
  label: string;
  href: string;
  Icon: typeof BarChart3;
  badge?: number;
}

export const ADMIN_NAV: { group: string; items: AdminNavItem[] }[] = [
  {
    group: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", Icon: LayoutGrid },
      { label: "Bookings", href: "/admin/bookings", Icon: CalendarCheck },
      { label: "Booking Slots", href: "/admin/booking-slots", Icon: CalendarCheck },
    ],
  },
  {
    group: "Catalog",
    items: [
      { label: "Categories", href: "/admin/categories", Icon: ClipboardList },
      { label: "Services", href: "/admin/services", Icon: FileText },
      { label: "Service Add-ons", href: "/admin/addons", Icon: ClipboardList },
      { label: "Homepage", href: "/admin/pages/homepage", Icon: Home },
      { label: "Blog", href: "/admin/blog", Icon: BookOpen },
      { label: "Testimonials", href: "/admin/testimonials", Icon: MessageSquareQuote },
    ],
  },
  {
    group: "Operations",
    items: [
      { label: "Professionals", href: "/admin/professionals", Icon: ShieldCheck },
      { label: "Customers", href: "/admin/customers", Icon: Users },
      { label: "Admins", href: "/admin/admins", Icon: UserCog },
      { label: "Support", href: "/admin/support", Icon: Headphones },
    ],
  },
  {
    group: "Finance",
    items: [
      { label: "Payments", href: "/admin/payments", Icon: CreditCard },
      { label: "Payouts", href: "/admin/payouts", Icon: BarChart3 },
    ],
  },
  {
    group: "Configuration",
    items: [
      { label: "Locations", href: "/admin/locations", Icon: MapPin },
      { label: "Marketing", href: "/admin/marketing", Icon: Ticket },
      { label: "Settings", href: "/admin/settings", Icon: Settings },
    ],
  },
];

export function AdminShell({
  children,
  actorName,
  actorRole,
  pendingProfessionals = 0,
  openTickets = 0,
}: {
  children: React.ReactNode;
  actorName: string;
  actorRole: string;
  pendingProfessionals?: number;
  openTickets?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin-login");
    router.refresh();
  }

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const badgeFor = (href: string) => {
    if (href === "/admin/professionals" && pendingProfessionals > 0) {
      return pendingProfessionals;
    }
    if (href === "/admin/support" && openTickets > 0) return openTickets;
    return undefined;
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-line px-5">
        <Link href="/admin" aria-label="Nivaas admin home">
          <BrandLogo />
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
        {ADMIN_NAV.map((section) => (
          <div key={section.group} className="mb-5 last:mb-0">
            <p className="mb-1.5 px-3 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-400">
              {section.group}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                const badge = badgeFor(item.href);
                const Icon = item.Icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-[0.875rem] font-medium transition-colors duration-150",
                        active
                          ? "bg-brand-50 text-brand-800"
                          : "text-ink-600 hover:bg-canvas-2 hover:text-ink-900",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-[1.0625rem] shrink-0",
                          active ? "text-brand-700" : "text-ink-400",
                        )}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge ? (
                        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-700 px-1.5 text-[0.6875rem] font-bold text-white">
                          {badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2 py-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[0.75rem] font-bold text-white">
            {actorName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8125rem] font-semibold text-ink-900">
              {actorName}
            </p>
            <p className="truncate text-[0.6875rem] capitalize text-ink-400">
              {actorRole.replace(/_/g, " ")}
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="mt-1 flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-[0.8125rem] font-medium text-ink-500 transition-colors duration-150 hover:bg-canvas-2 hover:text-ink-900"
        >
          Back to site
        </Link>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-[0.8125rem] font-medium text-danger-600 transition-colors duration-150 hover:bg-danger-50/40"
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-canvas-2">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-line bg-white lg:block">
        <div className="sticky top-0 h-dvh">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-[min(17rem,84vw)] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-line pr-3">
              <span className="pl-5 text-[0.8125rem] font-semibold text-ink-500">
                Admin
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-ink-500 hover:bg-canvas-2"
                aria-label="Close navigation"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            </div>
            <div className="h-[calc(100%-3.25rem)]">{sidebar}</div>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-ink-700 transition-colors duration-150 hover:bg-canvas-2 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-400">
              Admin console
            </p>
            <p className="truncate font-heading text-[0.9375rem] font-bold text-ink-900">
              {pageTitle(pathname)}
            </p>
          </div>

          <Link
            href="/admin/settings"
            className="hidden items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-[0.8125rem] font-medium text-ink-600 transition-colors duration-150 hover:bg-canvas-2 sm:flex"
          >
            <UserCog className="size-4 text-ink-400" strokeWidth={1.8} aria-hidden="true" />
            Account settings
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function pageTitle(pathname: string) {
  if (pathname === "/admin") return "Dashboard";
  const match = ADMIN_NAV.flatMap((s) => s.items).find((item) =>
    pathname.startsWith(item.href),
  );
  return match?.label ?? "Admin";
}
