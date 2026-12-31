"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, LogOut, Mail, UserPlus, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { SessionUser } from "@/lib/auth";

type AuthMode = "signin" | "register" | "reset" | "google";

export function LoginForm({ initialUser }: { initialUser: SessionUser | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const googleSetup = searchParams.get("google_setup") === "1";
  const googleError = searchParams.get("google_error");

  const [user, setUser] = React.useState<SessionUser | null>(initialUser);
  const [mode, setMode] = React.useState<AuthMode>(
    googleSetup ? "google" : "signin",
  );

  // Sign in state
  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");

  // Register state
  const [regName, setRegName] = React.useState("");
  const [regEmail, setRegEmail] = React.useState("");
  const [regPhone, setRegPhone] = React.useState("");
  const [regPassword, setRegPassword] = React.useState("");

  // Reset password state
  const [resetIdentifier, setResetIdentifier] = React.useState("");
  const [resetNewPassword, setResetNewPassword] = React.useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = React.useState("");

  // Google sign-in state
  const [googleEmail, setGoogleEmail] = React.useState("");
  const [googleName, setGoogleName] = React.useState("");

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(
    googleError === "admin_portal"
      ? "Admin accounts cannot sign in from the customer login page. Please use the Admin Console Login (/admin-login)."
      : googleError
        ? "Google sign-in could not be completed. Please try again."
        : null,
  );
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
  }

  async function submitLogin(targetIdentifier: string, pwd?: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: targetIdentifier,
          portal: "customer",
          ...(pwd ? { password: pwd } : {}),
        }),
      });
      const data = (await res.json()) as {
        user?: { fullName: string; role: string };
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Unable to sign in.");
        return;
      }

      toast({
        title: `Signed in as ${data.user?.fullName ?? "User"}`,
        tone: "success",
      });
      router.push(data.redirectTo ?? "/dashboard/profile");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    await submitLogin(identifier.trim(), password);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
        }),
      });
      const data = (await res.json()) as {
        user?: { fullName: string };
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Unable to create account.");
        return;
      }

      toast({
        title: `Welcome, ${data.user?.fullName ?? regName}`,
        description: "Your Nivaas account has been created.",
        tone: "success",
      });
      router.push(data.redirectTo ?? "/dashboard/profile");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (resetNewPassword !== resetConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: resetIdentifier.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to reset password.");
        return;
      }

      setSuccessMsg(data.message ?? "Password updated! Please sign in.");
      setIdentifier(resetIdentifier.trim());
      setPassword("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      setMode("signin");
      toast({ title: "Password reset", description: data.message, tone: "success" });
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: googleEmail.trim(),
          ...(googleName.trim() ? { fullName: googleName.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        user?: { fullName: string };
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Google sign-in failed.");
        return;
      }

      toast({
        title: `Signed in with Google as ${data.user?.fullName ?? googleEmail}`,
        tone: "success",
      });
      router.push(data.redirectTo ?? "/dashboard/profile");
      router.refresh();
    } catch {
      setError("Network error during Google sign-in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      toast({ title: "Signed out", tone: "info" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    const isAdmin = ["admin", "super_admin", "operations", "support"].includes(
      user.role,
    );
    return (
      <div className="mx-auto max-w-lg rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <UserRound className="size-6" />
          </div>
          <div>
            <h2 className="font-heading text-[1.25rem] font-semibold text-ink-900">
              {user.fullName}
            </h2>
            <p className="text-[0.875rem] text-ink-500">
              {user.email ?? user.phone} · Role:{" "}
              <span className="font-medium text-ink-800">{user.role}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href={isAdmin ? "/admin" : "/dashboard/profile"}>
              {isAdmin ? "Open Admin Console" : "Open My Profile"}
            </Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleLogout}
            disabled={loading}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      {/* Main Auth Card */}
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8">
        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-line pb-4">
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={
              mode === "signin"
                ? "rounded-[var(--radius-md)] bg-brand-700 px-4 py-2 text-[0.875rem] font-semibold text-white"
                : "rounded-[var(--radius-md)] bg-canvas-2 px-4 py-2 text-[0.875rem] font-medium text-ink-600 hover:bg-canvas-3"
            }
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={
              mode === "register"
                ? "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-brand-700 px-4 py-2 text-[0.875rem] font-semibold text-white"
                : "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-canvas-2 px-4 py-2 text-[0.875rem] font-medium text-ink-600 hover:bg-canvas-3"
            }
          >
            <UserPlus className="size-4" />
            Create Account
          </button>
          <button
            type="button"
            onClick={() => switchMode("reset")}
            className={
              mode === "reset"
                ? "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-brand-700 px-4 py-2 text-[0.875rem] font-semibold text-white"
                : "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-canvas-2 px-4 py-2 text-[0.875rem] font-medium text-ink-600 hover:bg-canvas-3"
            }
          >
            <KeyRound className="size-4" />
            Reset Password
          </button>
        </div>

        {/* Continue with Google */}
        {mode === "signin" || mode === "register" ? (
          <div className="mt-5">
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-center"
              onClick={() => {
                window.location.href = "/api/auth/google/start";
              }}
            >
              <Mail className="size-4 text-brand-700" />
              Continue with Google (Gmail)
            </Button>
            <div className="my-5 flex items-center gap-3 text-[0.75rem] uppercase tracking-wider text-ink-400">
              <span className="h-px flex-1 bg-line" />
              <span>or use phone / email</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          </div>
        ) : null}

        {successMsg ? (
          <p className="mb-4 rounded-[var(--radius-md)] border border-success-200 bg-success-50 px-3.5 py-2.5 text-[0.875rem] text-success-700">
            {successMsg}
          </p>
        ) : null}

        {error ? (
          <p className="mb-4 rounded-[var(--radius-md)] border border-danger-50 bg-danger-50/40 px-3.5 py-2.5 text-[0.875rem] text-danger-600">
            {error}
          </p>
        ) : null}

        {/* SIGN IN FORM */}
        {mode === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-[0.875rem] font-medium text-ink-800"
              >
                Gmail / Email ID or Mobile Number
              </label>
              <Input
                id="login-identifier"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. name@gmail.com or +919811112222"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[0.875rem] font-medium text-ink-800"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetIdentifier(identifier);
                    switchMode("reset");
                  }}
                  className="text-[0.8125rem] font-semibold text-brand-700 hover:underline"
                >
                  Forgot / Reset password?
                </button>
              </div>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (if set)"
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        ) : null}

        {/* CREATE ACCOUNT FORM */}
        {mode === "register" ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[0.875rem] font-medium text-ink-800">
                Full name
              </label>
              <Input
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-[0.875rem] font-medium text-ink-800">
                  Gmail / Email ID
                </label>
                <Input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@gmail.com"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.875rem] font-medium text-ink-800">
                  Mobile number
                </label>
                <Input
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+919876543210"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[0.875rem] font-medium text-ink-800">
                Create password
              </label>
              <Input
                type="password"
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        ) : null}

        {/* RESET PASSWORD FORM */}
        {mode === "reset" ? (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
              Reset your password
            </h2>
            <p className="text-[0.875rem] text-ink-500">
              Enter your registered Gmail / Email ID or mobile number and choose
              a new password.
            </p>

            <div className="space-y-1.5">
              <label className="block text-[0.875rem] font-medium text-ink-800">
                Email ID or Mobile Number
              </label>
              <Input
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder="name@gmail.com or +919811112222"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-[0.875rem] font-medium text-ink-800">
                  New password
                </label>
                <Input
                  type="password"
                  minLength={6}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[0.875rem] font-medium text-ink-800">
                  Confirm password
                </label>
                <Input
                  type="password"
                  minLength={6}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? "Resetting..." : "Update password"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => switchMode("signin")}
              >
                Back to Sign In
              </Button>
            </div>
          </form>
        ) : null}

        {/* GOOGLE SIGN-IN FORM (Fallback when GOOGLE_CLIENT_ID is not yet set) */}
        {mode === "google" ? (
          <form onSubmit={handleGoogleSignIn} className="mt-5 space-y-4">
            <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
              Continue with Google
            </h2>
            {googleSetup ? (
              <div className="rounded-[var(--radius-md)] border border-line bg-canvas-2 p-3.5 text-[0.8125rem] leading-relaxed text-ink-600">
                Live Google OAuth is ready to connect: add{" "}
                <code>GOOGLE_CLIENT_ID</code> and{" "}
                <code>GOOGLE_CLIENT_SECRET</code> in <code>.env</code> (with
                redirect URI{" "}
                <code>http://localhost:3000/api/auth/google/callback</code>).
                Meanwhile, you can test Google/Gmail sign-in below:
              </div>
            ) : (
              <p className="text-[0.875rem] text-ink-500">
                Enter your Gmail address to sign in or automatically create
                your customer account.
              </p>
            )}

            <div className="space-y-1.5">
              <label className="block text-[0.875rem] font-medium text-ink-800">
                Gmail address
              </label>
              <Input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[0.875rem] font-medium text-ink-800">
                Display name (for new accounts)
              </label>
              <Input
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="e.g. Denil Baby"
              />
            </div>

            <div className="flex gap-3">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? "Signing in..." : "Continue with Google"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => switchMode("signin")}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
