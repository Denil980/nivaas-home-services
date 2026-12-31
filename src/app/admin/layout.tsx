import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentSession } from "@/lib/auth";
import { getAdminMetrics } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin Console — Nivaas",
    template: "%s | Nivaas Admin",
  },
  robots: { index: false, follow: false },
};

const ELEVATED_ROLES = new Set(["admin", "super_admin", "operations", "support"]);

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session || !ELEVATED_ROLES.has(session.role)) {
    redirect("/admin-login");
  }

  const metrics = await getAdminMetrics();

  return (
    <AdminShell
      actorName={session.fullName}
      actorRole={session.role}
      pendingProfessionals={metrics.pendingProfessionals}
      openTickets={metrics.openTickets}
    >
      {children}
    </AdminShell>
  );
}
