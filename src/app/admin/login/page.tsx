import { redirect } from "next/navigation";
import {
  getVerifiedAdminSession,
  isAdminEnvConfigured,
} from "@/lib/auth/admin-auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getVerifiedAdminSession();
  if (session) {
    redirect("/admin");
  }

  const envConfigured = isAdminEnvConfigured();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-charcoal px-6 py-16 text-brand-white">
      {/* Subtle Brand Architectural Backdrop (Strictly Approved Palette) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(24,39,107,0.65) 0%, rgba(24,26,33,0) 55%), radial-gradient(circle at 85% 80%, rgba(30,139,252,0.16) 0%, rgba(24,26,33,0) 50%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-sm font-bold tracking-tight text-brand-white">
            MK
          </div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Mustafa Kamshka Studio
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-brand-white sm:text-3xl">
            Studio Admin Access
          </h1>
          <p className="mt-2 text-xs text-brand-white/70">
            Protected content management system — authorized access only.
          </p>
        </div>

        <AdminLoginForm envConfigured={envConfigured} />

        <div className="mt-6 text-center">
          <a
            href="/"
            className="text-xs font-medium text-brand-sky transition-colors hover:text-brand-orange"
          >
            ← Return to Public Portfolio
          </a>
        </div>
      </div>
    </main>
  );
}
