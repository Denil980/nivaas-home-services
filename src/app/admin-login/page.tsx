import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand/logo";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Login | Nivaas",
  description: "Sign in to the Nivaas Admin Console.",
  robots: { index: false, follow: false },
};

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

export default async function AdminLoginPage() {
  const session = await getCurrentSession();
  if (session && ELEVATED_ROLES.has(session.role)) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas-2 px-4 py-12">
      <div className="mb-8">
        <BrandLogo />
      </div>
      <div className="w-full">
        <AdminLoginForm />
      </div>
    </div>
  );
}
