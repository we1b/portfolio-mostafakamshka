import { readCmsStore } from "@/lib/cms/local-store";
import { AdminStaticShell } from "@/components/admin/AdminStaticShell";

export const dynamic = "force-static";

export default async function AdminPage() {
  const initialStore = await readCmsStore();
  return <AdminStaticShell initialStore={initialStore} />;
}
