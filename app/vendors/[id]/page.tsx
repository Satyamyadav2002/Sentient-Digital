"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, ShieldCheck, AlertTriangle, Clock } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Button } from "@/components/atoms/Button";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { deriveVendors, getPoMatchMeta } from "@/lib/finance";
import { apStatusTone } from "@/lib/ui";
import { formatRelativeTime, formatShortDate } from "@/lib/format";

export default function VendorDetailPage() {
  const params = useParams<{ id: string }>();
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const purchaseOrders = useFinanceStore((s) => s.purchaseOrders);
  const activities = useFinanceStore((s) => s.activities);

  const vendor = useMemo(
    () => deriveVendors(apInvoices).find((v) => v.id === params?.id) ?? null,
    [apInvoices, params?.id]
  );

  const vendorPos = useMemo(
    () =>
      vendor
        ? purchaseOrders.filter(
            (p) => p.vendor.toLowerCase() === vendor.name.toLowerCase()
          )
        : [],
    [vendor, purchaseOrders]
  );

  const vendorActivities = useMemo(
    () =>
      vendor
        ? activities.filter((a) =>
            `${a.title} ${a.description}`
              .toLowerCase()
              .includes(vendor.name.toLowerCase())
          )
        : [],
    [vendor, activities]
  );

  return (
    <AppShell>
      {!vendor ? (
        <EmptyState
          title="Vendor not found"
          description="No invoices exist for this vendor in the current browser ledger."
          action={
            <Link href="/vendors">
              <Button size="sm">Back to Vendors</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <Link
            href="/vendors"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vendors
          </Link>

          {/* Profile header */}
          <div className="rounded-card border border-hairline bg-surface p-6 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={vendor.riskTone} dot>
                    {vendor.riskLabel}
                  </Badge>
                  <Badge tone="neutral">{vendor.paymentTerms}</Badge>
                </div>
                <h1 className="text-2xl font-semibold text-ink">{vendor.name}</h1>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    {vendor.gstinValid ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber" />
                    )}
                    GSTIN: {vendor.gstin || "Not provided"}
                  </span>
                  <span>PAN: {vendor.pan}</span>
                  {vendor.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {vendor.email}
                    </span>
                  )}
                </div>
              </div>
              <Link href="/payables">
                <Button size="sm" variant="secondary">
                  View in Payables
                </Button>
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-hairline pt-5 lg:grid-cols-4">
              <div className="rounded-[12px] bg-canvas p-3.5">
                <p className="text-[11px] font-medium text-muted">Total Billed</p>
                <Amount value={vendor.totalBilled} className="mt-1 block text-lg font-semibold text-ink" />
              </div>
              <div className="rounded-[12px] bg-success-soft/55 p-3.5">
                <p className="text-[11px] font-medium text-success-dark">Total Paid</p>
                <Amount value={vendor.totalPaid} className="mt-1 block text-lg font-semibold text-success-dark" />
              </div>
              <div className="rounded-[12px] bg-amber-soft/55 p-3.5">
                <p className="text-[11px] font-medium text-amber">Outstanding</p>
                <Amount value={vendor.outstanding} className="mt-1 block text-lg font-semibold text-ink" />
              </div>
              <div className="rounded-[12px] bg-canvas p-3.5">
                <p className="text-[11px] font-medium text-muted">Avg Payment Days</p>
                <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                  {vendor.avgPaymentDays !== null ? `${vendor.avgPaymentDays} days` : "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="space-y-5 xl:col-span-8">
              <section className="overflow-hidden rounded-card border border-hairline bg-surface">
                <div className="border-b border-hairline px-5 py-4">
                  <h2 className="text-sm font-semibold text-ink">
                    Invoice History ({vendor.invoices.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                        <th className="px-4 py-2.5">Invoice #</th>
                        <th className="px-4 py-2.5">Due</th>
                        <th className="px-4 py-2.5">PO Match</th>
                        <th className="px-4 py-2.5 text-right">Amount</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline/80">
                      {vendor.invoices.map((inv) => {
                        const poMeta = getPoMatchMeta(inv);
                        return (
                          <tr key={inv.id} className="hover:bg-surface-hover">
                            <td className="px-4 py-3">
                              <Link
                                href={`/invoices/${inv.id}`}
                                className="font-medium text-accent hover:underline tabular-nums"
                              >
                                {inv.invoiceNo}
                              </Link>
                              <p className="text-xs text-muted">{inv.category}</p>
                            </td>
                            <td className="px-4 py-3 text-xs tabular-nums text-muted">
                              {inv.dueDate ? formatShortDate(inv.dueDate) : "—"}
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={poMeta.tone}>{poMeta.label}</Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Amount value={inv.totalAmount} className="font-semibold text-ink" />
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={apStatusTone(inv.status)}>{inv.status}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {vendorPos.length > 0 && (
                <section className="rounded-card border border-hairline bg-surface p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-ink">
                      Purchase Orders ({vendorPos.length})
                    </h2>
                    <Link href="/purchase-orders" className="text-xs font-semibold text-accent hover:underline">
                      Manage POs →
                    </Link>
                  </div>
                  <div className="divide-y divide-hairline">
                    {vendorPos.map((po) => (
                      <div key={po.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-ink tabular-nums">{po.poNumber}</p>
                          <p className="text-muted">Issued {formatShortDate(po.issueDate)} · {po.items.length} line(s)</p>
                        </div>
                        <Badge tone={po.status === "Received" || po.status === "Closed" ? "success" : "amber"}>
                          {po.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="xl:col-span-4">
              <section className="rounded-card border border-hairline bg-surface p-5 space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Clock className="h-4 w-4 text-accent" />
                  Activity Timeline
                </h2>
                {vendorActivities.length === 0 ? (
                  <p className="text-xs text-muted">No recent activity logged for this vendor.</p>
                ) : (
                  <ul className="space-y-3 border-l-2 border-hairline pl-4">
                    {vendorActivities.slice(0, 8).map((a) => (
                      <li key={a.id} className="relative">
                        <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent" />
                        <p className="text-xs font-semibold text-ink">{a.title}</p>
                        <p className="text-xs text-muted">{a.description}</p>
                        <p className="text-[11px] text-subtle">{formatRelativeTime(a.timestamp)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
