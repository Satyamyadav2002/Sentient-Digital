"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, Phone, ShieldCheck, Clock, Send } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Button } from "@/components/atoms/Button";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { deriveCustomers, getArOverdueDays } from "@/lib/finance";
import { arStatusTone } from "@/lib/ui";
import { formatRelativeTime, formatShortDate } from "@/lib/format";

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const activities = useFinanceStore((s) => s.activities);
  const sendArReminder = useFinanceStore((s) => s.sendArReminder);

  const customer = useMemo(
    () => deriveCustomers(arInvoices).find((c) => c.id === params?.id) ?? null,
    [arInvoices, params?.id]
  );

  const custActivities = useMemo(
    () =>
      customer
        ? activities.filter((a) =>
            `${a.title} ${a.description}`
              .toLowerCase()
              .includes(customer.name.toLowerCase())
          )
        : [],
    [customer, activities]
  );

  return (
    <AppShell>
      {!customer ? (
        <EmptyState
          title="Customer not found"
          description="No customer invoices exist for this account in the current ledger."
          action={
            <Link href="/customers">
              <Button size="sm">Back to Customers</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <Link
            href="/customers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customers
          </Link>

          <div className="rounded-card border border-hairline bg-surface p-6 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={customer.riskTone} dot>
                    {customer.riskLabel}
                    {customer.maxDaysOverdue > 0 ? ` (${customer.maxDaysOverdue}d)` : ""}
                  </Badge>
                  <Badge tone="neutral">{customer.paymentTerms}</Badge>
                </div>
                <h1 className="text-2xl font-semibold text-ink">{customer.name}</h1>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-success" />
                    GSTIN: {customer.gstin || "Not provided"}
                  </span>
                  <span>PAN: {customer.pan}</span>
                  {customer.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {customer.email}
                    </span>
                  )}
                  {customer.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {customer.phone}
                    </span>
                  )}
                </div>
              </div>
              <Link href="/receivables">
                <Button size="sm" variant="secondary">
                  View in Receivables
                </Button>
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-hairline pt-5 lg:grid-cols-4">
              <div className="rounded-[12px] bg-canvas p-3.5">
                <p className="text-[11px] font-medium text-muted">Total Billed</p>
                <Amount value={customer.totalBilled} className="mt-1 block text-lg font-semibold text-ink" />
              </div>
              <div className="rounded-[12px] bg-success-soft/55 p-3.5">
                <p className="text-[11px] font-medium text-success-dark">Total Collected</p>
                <Amount value={customer.totalPaid} className="mt-1 block text-lg font-semibold text-success-dark" />
              </div>
              <div className="rounded-[12px] bg-amber-soft/55 p-3.5">
                <p className="text-[11px] font-medium text-amber">Outstanding</p>
                <Amount value={customer.outstanding} className="mt-1 block text-lg font-semibold text-ink" />
              </div>
              <div className="rounded-[12px] bg-canvas p-3.5">
                <p className="text-[11px] font-medium text-muted">Avg Payment Days</p>
                <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                  {customer.avgPaymentDays !== null ? `${customer.avgPaymentDays} days` : "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <section className="overflow-hidden rounded-card border border-hairline bg-surface">
                <div className="border-b border-hairline px-5 py-4">
                  <h2 className="text-sm font-semibold text-ink">
                    Invoice History ({customer.invoices.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                        <th className="px-4 py-2.5">Invoice #</th>
                        <th className="px-4 py-2.5">Due</th>
                        <th className="px-4 py-2.5 text-right">Balance</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline/80">
                      {customer.invoices.map((inv) => {
                        const bal = Math.max(0, inv.totalAmount - inv.paidAmount);
                        const overdueDays = getArOverdueDays(inv);
                        return (
                          <tr key={inv.id} className="hover:bg-surface-hover">
                            <td className="px-4 py-3">
                              <p className="font-medium text-ink tabular-nums">{inv.invoiceNo}</p>
                              <p className="text-xs text-muted">{inv.description}</p>
                            </td>
                            <td className="px-4 py-3 text-xs tabular-nums text-muted">
                              <div>{formatShortDate(inv.dueDate)}</div>
                              {overdueDays > 0 && inv.status !== "Paid" && inv.status !== "Draft" && (
                                <span className="font-semibold text-clay">
                                  {overdueDays}d overdue
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Amount value={bal} className="font-semibold text-ink" />
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={arStatusTone(inv.status)}>{inv.status}</Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {inv.status !== "Paid" ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  leftIcon={<Send className="h-3 w-3" />}
                                  onClick={() => sendArReminder(inv.id, "Email")}
                                >
                                  Remind
                                </Button>
                              ) : (
                                <span className="text-xs text-success-dark font-medium">Settled</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <div className="xl:col-span-4">
              <section className="rounded-card border border-hairline bg-surface p-5 space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Clock className="h-4 w-4 text-accent" />
                  Activity Timeline
                </h2>
                {custActivities.length === 0 ? (
                  <p className="text-xs text-muted">No recent activity logged for this customer.</p>
                ) : (
                  <ul className="space-y-3 border-l-2 border-hairline pl-4">
                    {custActivities.slice(0, 8).map((a) => (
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
