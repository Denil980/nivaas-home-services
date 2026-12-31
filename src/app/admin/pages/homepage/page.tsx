import type { Metadata } from "next";
import { HomepageSectionsManager } from "@/components/admin/homepage-sections-manager";
import { getAdminHomepageSections } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Homepage Sections",
};

export default async function AdminHomepageSectionsPage() {
  const sections = await getAdminHomepageSections();

  return <HomepageSectionsManager sections={sections} />;
}
