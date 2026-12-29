"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { SearchBar } from "@/components/molecules/SearchBar";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { deriveVendors } from "@/lib/finance";

export default function VendorsPage() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const [search, setSearch] = useState("");

  const vendors = useMemo(() => deriveVendors(apInvoices), [apInvoices]);
  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      vendors.filter(
        (v) =>
          !q ||
          v.name.toLowerCase().includes(q) ||
          v.gstin.toLowerCase().includes(q) ||
          v.pan.toLowerCase().includes(q)
      ),
    [vendors, q]
  );

  const totalOutstanding = vendors.reduce((s, v) => s + v.outstanding, 0);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Vendor Directory"
        title="Vendors &"
        italicAccent="360° profiles."
        description="Derived live from your payables ledger — zero duplicate master tables. Click any vendor for full history, GSTIN/PAN, POs, and risk status."
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search vendor name, GSTIN, PAN…"
            className="w-full sm:max-w-sm"
          />
          <div className="text-xs text-muted">
            {vendors.length} vendors · Total outstanding{" "}
            <Amount value={totalOutstanding} className="font-semibold text-ink" />
          </div>
        </div>

        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No matching vendors"
                description="Try clearing the search query or add a vendor invoice in Payables."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3">Vendor</th>
                    <th className="px-4 py-3">GSTIN / PAN</th>
                    <th className="px-4 py-3 text-center">Bills</th>
                    <th className="px-4 py-3 text-right">Billed</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                    <th className="px-4 py-3">Risk / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/80">
                  {filtered.map((v) => (
                    <tr key={v.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/vendors/${v.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent"
                        >
                          {v.name}
                          <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                        </Link>
                        <p className="text-xs text-muted">{v.email || "No email on file"}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums">
                        <div className="text-ink-secondary">{v.gstin || "Not provided"}</div>
                        <div className="text-muted">PAN: {v.pan}</div>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-medium tabular-nums text-ink-secondary">
                        {v.invoiceCount}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={v.totalBilled} className="text-ink-secondary" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={v.totalPaid} className="text-success-dark" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={v.outstanding} className="font-semibold text-ink" />
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={v.riskTone} dot>
                          {v.riskLabel}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
