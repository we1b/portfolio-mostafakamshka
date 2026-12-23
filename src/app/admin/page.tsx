import { redirect } from "next/navigation";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import {
  getSystemIntegrationStatus,
  readCmsStore,
} from "@/lib/cms/local-store";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const store = await readCmsStore();
  const status = getSystemIntegrationStatus();

  return (
    <AdminDashboardClient
      adminEmail={session.email}
      initialStore={store}
      integrationStatus={status}
    />
  );
}
