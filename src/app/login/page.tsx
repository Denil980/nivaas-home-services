import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to your Nivaas customer, operations, or admin account.",
};

export default async function LoginPage() {
  const session = await getCurrentSession();

  return (
    <InfoPageShell
      eyebrow="Customer Account"
      title="Login or Create Account"
      description="Sign in with Google, Gmail/Email, or mobile number — or create a new customer account and reset your password anytime."
    >
      <LoginForm initialUser={session} />
    </InfoPageShell>
  );
}
