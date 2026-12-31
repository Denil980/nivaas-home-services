"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const ADMIN_DEMO_ACCOUNTS = [
  {
    label: "Super Admin (Rohan Iyer)",
    identifier: "admin@nivaas.example",
  },
  {
    label: "Operations (Meera Krishnan)",
    identifier: "ops@nivaas.example",
  },
  {
    label: "Support (Arjun Nair)",
    identifier: "support@nivaas.example",
  },
];

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

export function AdminLoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [identifier, setIdentifier] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function signIn(targetIdentifier: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: targetIdentifier, portal: "admin" }),
      });
      const data = (await res.json()) as {
        user?: { fullName: string; role: string };
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Invalid admin account.");
        return;
      }

      if (!data.user || !ELEVATED_ROLES.has(data.user.role)) {
        await fetch("/api/auth/logout", { method: "POST" });
        setError(
          "This account does not have Admin Console access. Please use an admin, operations, or support account.",
        );
        return;
      }

      toast({
        title: `Welcome, ${data.user.fullName}`,
        description: `Signed in to Admin Console (${data.user.role})`,
        tone: "success",
      });
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await signIn(identifier.trim());
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2.5 text-brand-700">
          <ShieldCheck className="size-6" />
          <h1 className="font-heading text-[1.375rem] font-bold text-ink-900">
            Admin Console Login
          </h1>
        </div>
        <p className="mt-2 text-[0.875rem] text-ink-500">
          Sign in with an elevated Nivaas account (Admin, Operations, or
          Support) to manage services, content, bookings, and partners.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-identifier"
              className="block text-[0.875rem] font-medium text-ink-800"
            >
              Admin email or phone
            </label>
            <Input
              id="admin-identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@nivaas.example"
              required
            />
          </div>

          {error ? (
            <p className="rounded-[var(--radius-md)] border border-danger-50 bg-danger-50/40 px-3 py-2 text-[0.875rem] text-danger-600">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in to Admin Console"}
          </Button>
        </form>

        <div className="mt-6 border-t border-line pt-5">
          <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-ink-400">
            Quick demo access
          </p>
          <div className="mt-3 grid gap-2">
            {ADMIN_DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.identifier}
                type="button"
                disabled={loading}
                onClick={() => {
                  setIdentifier(acc.identifier);
                  void signIn(acc.identifier);
                }}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-line bg-canvas-2 px-3.5 py-2.5 text-left text-[0.875rem] transition-colors hover:border-brand-500 disabled:opacity-60"
              >
                <span className="font-medium text-ink-800">{acc.label}</span>
                <span className="text-[0.8125rem] font-semibold text-brand-700">
                  Sign in &rarr;
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-[0.875rem] text-ink-500">
        <Link href="/" className="font-medium text-brand-700 hover:underline">
          &larr; Back to Nivaas home
        </Link>
        {" · "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Customer login
        </Link>
      </p>
    </div>
  );
}
