"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Headphones,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  Settings,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatINR } from "@/lib/utils";

export interface CustomerProfileData {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
}

export interface CustomerBookingItem {
  id: string;
  reference: string;
  scheduledDate: string;
  scheduledSlot: string;
  status: string;
  cancellationReason?: string | null;
  paymentStatus: string;
  totalMinor: number;
  city: string;
}

export interface CustomerRefundItem {
  id: string;
  bookingId: string;
  reference: string;
  amountMinor: number;
  status: string;
  reason: string | null;
  createdAt: string;
}

export interface CustomerNotificationItem {
  id: string;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

const CURRENT_STATUSES = new Set([
  "pending_confirmation",
  "confirmed",
  "assigned",
  "on_the_way",
  "arrived",
  "in_progress",
]);

export function CustomerProfileDashboard({
  initialProfile,
  bookings,
  refunds,
  notifications = [],
  supportPhone,
  supportEmail,
}: {
  initialProfile: CustomerProfileData;
  bookings: CustomerBookingItem[];
  refunds: CustomerRefundItem[];
  notifications?: CustomerNotificationItem[];
  supportPhone: string;
  supportEmail: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  // Profile state
  const [profile, setProfile] = React.useState(initialProfile);
  const [editingProfile, setEditingProfile] = React.useState(false);
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [phone, setPhone] = React.useState(initialProfile.phone ?? "");
  const [email, setEmail] = React.useState(initialProfile.email ?? "");
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(
    initialProfile.avatarUrl,
  );
  const [newPassword, setNewPassword] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Bookings & Refunds tabs
  const [activeTab, setActiveTab] = React.useState<
    "current" | "past" | "cancelled" | "refunds"
  >("current");

  // Help panel state
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [supportSubject, setSupportSubject] = React.useState("");
  const [supportMessage, setSupportMessage] = React.useState("");
  const [sendingSupport, setSendingSupport] = React.useState(false);

  const currentBookings = bookings.filter((b) => CURRENT_STATUSES.has(b.status));
  const pastBookings = bookings.filter((b) => b.status === "completed");
  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");
  const totalRefundMinor = refunds.reduce((sum, r) => sum + r.amountMinor, 0);

  function handleAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      toast({
        title: "Image too large",
        description: "Please choose an image under 1 MB.",
        tone: "error",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleResetForm() {
    setFullName(profile.fullName);
    setPhone(profile.phone ?? "");
    setEmail(profile.email ?? "");
    setAvatarUrl(profile.avatarUrl);
    setNewPassword("");
    toast({ title: "Form reset to saved profile", tone: "info" });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone: phone.trim() || null,
          email: email.trim() || null,
          avatarUrl,
          ...(newPassword ? { newPassword } : {}),
        }),
      });
      const data = (await res.json()) as {
        profile?: CustomerProfileData;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        toast({
          title: "Could not save settings",
          description: data.error ?? "Unable to update profile.",
          tone: "error",
        });
        return;
      }

      setProfile(data.profile);
      setNewPassword("");
      setEditingProfile(false);
      toast({
        title: "Profile updated",
        description: data.message,
        tone: "success",
      });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleResetPassword() {
    if (!window.confirm("Reset your saved password?")) return;
    setSavingProfile(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: true }),
      });
      const data = (await res.json()) as {
        profile?: CustomerProfileData;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        toast({
          title: "Reset failed",
          description: data.error ?? "Unable to reset password.",
          tone: "error",
        });
        return;
      }
      setProfile(data.profile);
      setNewPassword("");
      toast({ title: "Password reset", tone: "success" });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSendSupport(e: React.FormEvent) {
    e.preventDefault();
    setSendingSupport(true);
    try {
      const res = await fetch("/api/customer/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: supportSubject,
          message: supportMessage,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        toast({
          title: "Could not send message",
          description: data.error ?? "Unable to send support message.",
          tone: "error",
        });
        return;
      }
      toast({
        title: "Message sent",
        description: data.message,
        tone: "success",
      });
      setSupportSubject("");
      setSupportMessage("");
      setHelpOpen(false);
    } finally {
      setSendingSupport(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const displayedBookings =
    activeTab === "current"
      ? currentBookings
      : activeTab === "past"
        ? pastBookings
        : cancelledBookings;

  return (
    <div className="space-y-8">
      {/* Top quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-3.5">
          <Button size="lg" asChild>
            <Link href="/services">
              <Search className="size-4.5" />
              Book New Service / Search Services
            </Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={() => setHelpOpen((v) => !v)}
          >
            <Headphones className="size-4.5" />
            Help & Support
          </Button>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => void handleLogout()}
        >
          <LogOut className="size-4.5" />
          Sign out
        </Button>
      </div>

      {/* Help & Contact Agency panel */}
      {helpOpen ? (
        <div className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[1.125rem] font-bold text-ink-900">
                Contact Nivaas Support Authority
              </h2>
              <p className="mt-0.5 text-[0.875rem] text-ink-500">
                Call our support desk directly or send a message below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" asChild>
                <a href={`tel:${supportPhone.replace(/\s/g, "")}`}>
                  <Phone className="size-4" />
                  Call {supportPhone}
                </a>
              </Button>
              <Button variant="secondary" asChild>
                <a href={`mailto:${supportEmail}`}>
                  <Mail className="size-4" />
                  Email {supportEmail}
                </a>
              </Button>
            </div>
          </div>

          <form onSubmit={handleSendSupport} className="space-y-3 border-t border-line pt-4">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Subject
              </label>
              <Input
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="e.g. Need help with my booking or refund"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Message
              </label>
              <Textarea
                rows={3}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Describe your question or issue..."
                required
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={sendingSupport}>
                <MessageSquare className="size-4" />
                {sendingSupport ? "Sending..." : "Send message to agency"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setHelpOpen(false)}
              >
                Close
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="grid gap-8 xl:gap-10 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        {/* Profile Card + Settings */}
        <aside className="space-y-5">
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-xs">
            <div className="h-20 bg-gradient-to-r from-brand-700 to-brand-600" />
            <div className="px-6 pb-7 sm:px-8 sm:pb-8">
              <div className="-mt-10">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="size-20 rounded-full border-4 border-white bg-white object-cover shadow-sm"
                  />
                ) : (
                  <div className="flex size-20 items-center justify-center rounded-full border-4 border-white bg-brand-50 font-heading text-[1.75rem] font-bold text-brand-700 shadow-sm">
                    {profile.fullName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="mt-3 min-w-0">
                  <h2 className="truncate font-heading text-[1.375rem] font-bold text-ink-900">
                    {profile.fullName}
                  </h2>
                  <p className="truncate text-[0.875rem] text-ink-500">
                    {profile.email ?? profile.phone ?? "Customer"}
                  </p>
                </div>
              </div>

              <dl className="mt-6 divide-y divide-line border-t border-line text-[0.875rem]">
                <div className="flex justify-between gap-3 py-3">
                  <dt className="text-ink-400">User ID</dt>
                  <dd className="truncate font-mono text-ink-700" title={profile.id}>
                    {profile.id.slice(0, 14)}…
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-3">
                  <dt className="text-ink-400">Mobile</dt>
                  <dd className="font-medium text-ink-800">
                    {profile.phone ?? "Not set"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-3">
                  <dt className="text-ink-400">Email</dt>
                  <dd className="truncate font-medium text-ink-800">
                    {profile.email ?? "Not set"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-3">
                  <dt className="text-ink-400">Password</dt>
                  <dd className="font-medium text-ink-800">
                    {profile.hasPassword ? "•••••••• (Set)" : "Not set"}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  onClick={() => setEditingProfile((v) => !v)}
                >
                  <Settings className="size-4.5" />
                  {editingProfile ? "Hide Profile Settings" : "Profile Settings"}
                </Button>
              </div>
            </div>
          </div>

          {editingProfile ? (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-[1rem] font-bold text-ink-900">
                  Profile Settings
                </h3>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-ink-500 hover:text-ink-800"
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </button>
              </div>

              {/* Profile Image Upload */}
              <div className="space-y-1.5">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Profile image
                </label>
                <div className="flex items-center gap-3">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Preview"
                      className="size-12 rounded-full border border-line object-cover"
                    />
                  ) : (
                    <div className="flex size-12 items-center justify-center rounded-full bg-canvas-2 text-ink-500">
                      <UserRound className="size-5" />
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-line bg-canvas-2 px-3 py-1.5 text-[0.8125rem] font-semibold text-ink-800 hover:bg-canvas-3">
                    <Camera className="size-3.5" />
                    Upload photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFile}
                      className="sr-only"
                    />
                  </label>
                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl(null)}
                      className="text-[0.75rem] font-semibold text-danger-600 hover:underline"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Full name
                </label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Mobile number
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Email address
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[0.8125rem] font-medium text-ink-700">
                    New password
                  </label>
                  {profile.hasPassword ? (
                    <button
                      type="button"
                      onClick={() => void handleResetPassword()}
                      className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-danger-600 hover:underline"
                    >
                      <KeyRound className="size-3" />
                      Reset password
                    </button>
                  ) : null}
                </div>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter 6+ characters to set/change"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? "Saving..." : "Save settings"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditingProfile(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </aside>

        {/* View Bookings & Refunds Section */}
        <section className="space-y-6">
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-6 shadow-xs">
              <p className="text-[0.75rem] font-bold uppercase tracking-wider text-ink-400">
                Active Bookings
              </p>
              <p className="mt-2 font-heading text-[1.75rem] font-bold text-ink-900 tabular">
                {currentBookings.length}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-6 shadow-xs">
              <p className="text-[0.75rem] font-bold uppercase tracking-wider text-ink-400">
                Completed Visits
              </p>
              <p className="mt-2 font-heading text-[1.75rem] font-bold text-ink-900 tabular">
                {pastBookings.length}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-6 shadow-xs">
              <p className="text-[0.75rem] font-bold uppercase tracking-wider text-ink-400">
                Total Refunds
              </p>
              <p className="mt-2 font-heading text-[1.75rem] font-bold text-brand-700 tabular">
                {formatINR(totalRefundMinor)}
              </p>
            </div>
          </div>

          {notifications.length > 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-brand-200 bg-brand-50/60 p-5 sm:p-6 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-heading text-[1.125rem] font-bold text-brand-900">
                  Notifications ({notifications.filter((n) => !n.isRead).length} unread)
                </h2>
              </div>
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-brand-200/70 bg-white px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-[0.875rem] font-semibold text-ink-900">
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-[0.8125rem] text-ink-600">
                        {n.body}
                      </p>
                    </div>
                    {n.actionUrl ? (
                      <Link
                        href={n.actionUrl}
                        className="shrink-0 text-[0.8125rem] font-semibold text-brand-700 hover:underline"
                      >
                        View details &rarr;
                      </Link>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 shadow-xs">
            <div>
              <h2 className="font-heading text-[1.375rem] font-bold text-ink-900">
                View Bookings & Refunds
              </h2>
              <p className="mt-1 text-[0.9375rem] text-ink-500">
                Track your active visits, completed history, cancelled
                bookings, and total refunds received.
              </p>
            </div>

            {/* Filter tabs */}
            <div className="mt-6 flex flex-wrap gap-2.5 border-b border-line pb-4">
              {[
                { key: "current", label: `Current (${currentBookings.length})` },
                { key: "past", label: `Past (${pastBookings.length})` },
                {
                  key: "cancelled",
                  label: `Cancelled (${cancelledBookings.length})`,
                },
                { key: "refunds", label: `Refunds (${refunds.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      tab.key as "current" | "past" | "cancelled" | "refunds",
                    )
                  }
                  className={
                    activeTab === tab.key
                      ? "rounded-[var(--radius-md)] bg-brand-700 px-4 py-2 text-[0.875rem] font-semibold text-white"
                      : "rounded-[var(--radius-md)] bg-canvas-2 px-4 py-2 text-[0.875rem] font-medium text-ink-600 hover:bg-canvas-3"
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="mt-6 space-y-4">
              {activeTab === "refunds" ? (
                refunds.length > 0 ? (
                  refunds.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] border border-line p-5 sm:p-6"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-heading text-[1rem] font-semibold text-ink-900">
                            Booking {r.reference}
                          </span>
                          <Badge
                            variant={
                              r.status === "completed" ? "success" : "neutral"
                            }
                            size="sm"
                          >
                            {r.status}
                          </Badge>
                        </div>
                        <p className="text-[0.875rem] text-ink-500">
                          {r.reason ?? "Booking refund"} ·{" "}
                          {formatDate(r.createdAt)}
                        </p>
                      </div>
                      <span className="font-heading text-[1.125rem] font-bold text-success-600 tabular">
                        +{formatINR(r.amountMinor)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="py-10 text-center text-[0.9375rem] text-ink-500">
                    No refunds recorded for your account yet. Total refunds:{" "}
                    <strong>{formatINR(0)}</strong>.
                  </p>
                )
              ) : displayedBookings.length > 0 ? (
                displayedBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-line p-5 sm:p-6 sm:flex-row sm:items-center transition-colors hover:bg-canvas-2/50"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-heading text-[1rem] font-semibold text-ink-900">
                          {b.reference}
                        </span>
                        <BookingStatusBadge status={b.status as never} />
                        <PaymentStatusBadge status={b.paymentStatus as never} />
                      </div>
                      <p className="text-[0.875rem] text-ink-500">
                        {formatDate(b.scheduledDate)} · {b.scheduledSlot} ·{" "}
                        {b.city}
                      </p>
                      {b.status === "cancelled" && b.cancellationReason ? (
                        <p className="text-[0.8125rem] text-danger-700">
                          Reason: {b.cancellationReason}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-5">
                      <span className="font-heading text-[1.125rem] font-bold text-ink-900 tabular">
                        {formatINR(b.totalMinor)}
                      </span>
                      <Button variant="secondary" asChild>
                        <Link href={`/booking/${b.id}/confirmed`}>
                          View details
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center">
                  <p className="text-[0.9375rem] text-ink-500">
                    No {activeTab} bookings found.
                  </p>
                  <Button asChild className="mt-4">
                    <Link href="/services">Book New Service</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
