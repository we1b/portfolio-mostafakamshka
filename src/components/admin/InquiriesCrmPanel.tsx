"use client";

import { useMemo, useState } from "react";
import { Mail, Search } from "lucide-react";
import type { ClientInquiry, InquiryStatus } from "@/types/studio";

export function InquiriesCrmPanel({
  inquiries,
  onUpdateInquiry,
}: {
  inquiries: ClientInquiry[];
  onUpdateInquiry: (id: string, patch: Partial<ClientInquiry>) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | InquiryStatus>("ALL");

  const filtered = useMemo(() => {
    return inquiries.filter((inq) => {
      if (statusFilter !== "ALL" && inq.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          inq.fullName.toLowerCase().includes(q) ||
          inq.email.toLowerCase().includes(q) ||
          inq.companyOrBrand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [inquiries, statusFilter, query]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
          Private Client Pipeline
        </p>
        <h1 className="mt-1 text-2xl font-bold">Inquiries & CRM</h1>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-brand-white/45" />
          <input
            type="text"
            placeholder="Search client name, email, or brand..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal py-2 pr-3 pl-9 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | InquiryStatus)
          }
          className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="IN_DISCUSSION">In Discussion</option>
          <option value="PROPOSAL_SENT">Proposal Sent</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-white/20 p-12 text-center text-xs text-brand-white/60">
          <Mail className="mx-auto mb-3 h-6 w-6 text-brand-sky" />
          No client inquiries yet. Submissions from{" "}
          <code className="text-brand-sky">/start-a-project</code> appear here
          privately (never in public static files).
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inq) => (
            <div
              key={inq.id}
              className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-brand-white">
                    {inq.fullName} ·{" "}
                    <span className="text-brand-sky">{inq.email}</span>
                  </p>
                  <p className="mt-0.5 text-brand-white/65">
                    {inq.companyOrBrand} · Budget: {inq.budgetRange} ·{" "}
                    {new Date(inq.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <select
                  value={inq.status}
                  onChange={(e) =>
                    onUpdateInquiry(inq.id, {
                      status: e.target.value as InquiryStatus,
                    })
                  }
                  className="rounded-lg border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="IN_DISCUSSION">In Discussion</option>
                  <option value="PROPOSAL_SENT">Proposal Sent</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>

              <p className="text-brand-white/80">{inq.projectDescription}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
