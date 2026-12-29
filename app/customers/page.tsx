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
import { deriveCustomers } from "@/lib/finance";

export default function CustomersPage() {
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const [search, setSearch] = useState("");

  const customers = useMemo(() => deriveCustomers(arInvoices), [arInvoices]);
  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      customers.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.gstin.toLowerCase().includes(q) ||
          c.pan.toLowerCase().includes(q)
      ),
    [customers, q]
  );

  const totalOutstanding = customers.reduce((s, c) => s + c.outstanding, 0);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Customer Directory"
        title="Customers &"
        italicAccent="360° profiles."
        description="Live receivables rollup derived from customer invoices — click any account for payment behavior, overdue exposure, GSTIN/PAN, and reminders."
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search customer name, GSTIN, PAN…"
            className="w-full sm:max-w-sm"
          />
          <div className="text-xs text-muted">
            {customers.length} customers · Total receivable{" "}
            <Amount value={totalOutstanding} className="font-semibold text-ink" />
          </div>
        </div>

        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No matching customers"
                description="Clear the search filter or issue a new invoice in Receivables."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-4 py-3">GSTIN / PAN</th>
                    <th className="px-4 py-3 text-center">Invoices</th>
                    <th className="px-4 py-3 text-right">Billed</th>
                    <th className="px-4 py-3 text-right">Collected</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                    <th className="px-4 py-3">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/80">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/customers/${c.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent"
                        >
                          {c.name}
                          <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                        </Link>
                        <p className="text-xs text-muted">{c.email || c.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums">
                        <div className="text-ink-secondary">{c.gstin || "Not provided"}</div>
                        <div className="text-muted">PAN: {c.pan}</div>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-medium tabular-nums">
                        {c.invoiceCount}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={c.totalBilled} className="text-ink-secondary" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={c.totalPaid} className="text-success-dark" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={c.outstanding} className="font-semibold text-ink" />
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={c.riskTone} dot>
                          {c.riskLabel}
                          {c.maxDaysOverdue > 0 ? ` (${c.maxDaysOverdue}d)` : ""}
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
