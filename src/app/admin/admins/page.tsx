import type { Metadata } from "next";
import { AdminsManager } from "@/components/admin/admins-manager";
import { getCurrentSession } from "@/lib/auth";
import { getAdminUsers } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admins",
};

export default async function AdminAdminsPage() {
  const [admins, session] = await Promise.all([
    getAdminUsers(),
    getCurrentSession(),
  ]);

  return (
    <AdminsManager
      admins={admins}
      currentUserId={session?.userId ?? ""}
      isSuperAdmin={session?.role === "super_admin"}
    />
  );
}
