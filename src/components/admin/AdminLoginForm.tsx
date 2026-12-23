"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, AlertCircle, ArrowRight } from "lucide-react";

export function AdminLoginForm({ envConfigured }: { envConfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Sign-in failed. Please verify your credentials.");
        setSubmitting(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error while contacting the authentication server.");
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-brand-white/15 bg-brand-indigo/35 p-7 shadow-2xl backdrop-blur-xl sm:p-8">
      {!envConfigured && (
        <div className="mb-6 rounded-xl border border-brand-orange/50 bg-brand-orange/15 p-4 text-xs leading-relaxed text-brand-white">
          <p className="font-bold text-brand-orange">
            Environment Configuration Required
          </p>
          <p className="mt-1 text-brand-white/85">
            Admin credentials are not loaded yet. Ensure{" "}
            <code className="rounded bg-brand-charcoal px-1.5 py-0.5 text-brand-sky">
              .env
            </code>{" "}
            contains{" "}
            <code className="text-brand-sky">
              AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_SALT, ADMIN_PASSWORD_HASH
            </code>{" "}
            and restart the Next.js server.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-brand-orange bg-brand-orange/15 p-3.5 text-xs text-brand-white"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs font-semibold tracking-wider text-brand-sky uppercase"
          >
            Administrator Email
          </label>
          <div className="relative mt-2">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-brand-white/45" />
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={!envConfigured || submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mustafa@kamshka.studio"
              className="w-full rounded-xl border border-brand-white/20 bg-brand-charcoal py-3 pr-4 pl-10 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-semibold tracking-wider text-brand-sky uppercase"
          >
            Password
          </label>
          <div className="relative mt-2">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-brand-white/45" />
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={!envConfigured || submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-brand-white/20 bg-brand-charcoal py-3 pr-4 pl-10 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!envConfigured || submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric disabled:opacity-50"
        >
          <span>{submitting ? "Verifying Session..." : "Sign In to Dashboard"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
