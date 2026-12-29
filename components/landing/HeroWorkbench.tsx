"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  X,
  Send,
  FileCheck2,
  GitCompareArrows,
  ArrowDownLeft,
  Landmark,
  Plus,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  computeDashboardMetrics,
  computeGstSummary,
  computeTdsRegister,
  getArOverdueDays,
  getPoMatchMeta,
} from "@/lib/finance";
import { formatINR } from "@/lib/format";
import { Badge } from "@/components/atoms/Badge";
import { cn } from "@/lib/cn";

type TabId = "approvals" | "recon" | "collections" | "compliance";

export function HeroWorkbench() {
  const [tab, setTab] = useState<TabId>("approvals");

  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const bankLines = useFinanceStore((s) => s.bankLines);
  const bookEntries = useFinanceStore((s) => s.bookEntries);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const settings = useFinanceStore((s) => s.settings);

  const approveApInvoice = useFinanceStore((s) => s.approveApInvoice);
  const rejectApInvoice = useFinanceStore((s) => s.rejectApInvoice);
  const acceptReconMatch = useFinanceStore((s) => s.acceptReconMatch);
  const createBookEntryForUnmatched = useFinanceStore(
    (s) => s.createBookEntryForUnmatched
  );
  const sendArReminder = useFinanceStore((s) => s.sendArReminder);

  const metrics = computeDashboardMetrics({
    apInvoices,
    arInvoices,
    reconMatches,
    expenses,
    settings: { baseCashBalance: settings.baseCashBalance },
  });

  const pendingBills = apInvoices.filter(
    (i) => i.status === "Pending Approval" || i.status === "Captured"
  );
  const openRecon = reconMatches.filter(
    (m) => m.status === "suggested" || m.status === "unmatched"
  );
  const overdueAr = arInvoices.filter(
    (i) => i.status !== "Paid" && i.status !== "Draft" && getArOverdueDays(i) > 0
  );
  const gst = computeGstSummary(apInvoices, arInvoices);
  const tds = computeTdsRegister(apInvoices, paymentRuns);

  const tabs: { id: TabId; label: string; count?: number; icon: React.ReactNode }[] = [
    {
      id: "approvals",
      label: "Approvals",
      count: pendingBills.length,
      icon: <FileCheck2 className="h-3.5 w-3.5" />,
    },
    {
      id: "recon",
      label: "Bank Match",
      count: openRecon.length,
      icon: <GitCompareArrows className="h-3.5 w-3.5" />,
    },
    {
      id: "collections",
      label: "Overdue AR",
      count: overdueAr.length,
      icon: <ArrowDownLeft className="h-3.5 w-3.5" />,
    },
    {
      id: "compliance",
      label: "GST & TDS",
      icon: <Landmark className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="overflow-hidden rounded-[20px] border border-hairline-strong bg-surface shadow-[0_24px_60px_-24px_rgba(17,34,27,0.18),0_2px_8px_rgba(17,34,27,0.04)]">
      {/* Realistic application chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-hairline bg-canvas px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5DEC9]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D8D0B9]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#C9C0A6]" />
          </span>
          <span className="ml-2 truncate text-[11.5px] font-medium text-ink-secondary">
            {settings.companyName} · Month-End Desk
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-success-border bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success-dark">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Interactive
        </span>
      </div>

      {/* Live tab bar */}
      <div
        role="tablist"
        aria-label="Live finance desk preview"
        className="flex items-center gap-1 overflow-x-auto border-b border-hairline bg-surface px-3 py-2"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
                active
                  ? "bg-accent text-white"
                  : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
              )}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  suppressHydrationWarning
                  className={cn(
                    "rounded-pill px-1.5 py-px text-[10px] font-semibold tabular-nums",
                    active ? "bg-white/20 text-white" : "bg-surface-subtle text-muted"
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Working live rows */}
      <div className="min-h-[304px] bg-surface p-3.5">
        {tab === "approvals" && (
          <div className="space-y-2">
            {pendingBills.length === 0 ? (
              <div className="flex h-[260px] flex-col items-center justify-center rounded-[12px] border border-dashed border-hairline bg-canvas/50 text-center px-6">
                <p className="text-sm font-semibold text-ink">Queue cleared</p>
                <p className="mt-1 text-xs text-muted">
                  All pending vendor bills have been reviewed. Changes are saved to the Dashboard.
                </p>
                <Link
                  href="/payables"
                  className="mt-3 text-xs font-semibold text-accent hover:underline"
                >
                  Add a new vendor invoice →
                </Link>
              </div>
            ) : (
              pendingBills.slice(0, 4).map((inv) => {
                const poMeta = getPoMatchMeta(inv);
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-canvas/45 px-3 py-2.5 transition-colors hover:border-hairline-strong hover:bg-surface"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          href={`/invoices/${inv.id}`}
                          className="truncate text-[13px] font-semibold text-ink hover:text-accent"
                        >
                          {inv.vendor}
                        </Link>
                        <Badge tone={poMeta.tone} className="shrink-0 px-2 py-0 text-[10px]">
                          {poMeta.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted tabular-nums">
                        {inv.invoiceNo} · {inv.approvalLevel}
                        {inv.poNumber ? ` · ${inv.poNumber}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-ink tabular-nums">
                        {formatINR(inv.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => approveApInvoice(inv.id, "Approved from landing desk")}
                        aria-label={`Approve ${inv.vendor}`}
                        title="Approve"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-success-border bg-success-soft text-success-dark transition-colors hover:bg-success hover:text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectApInvoice(inv.id, "Returned from landing desk")}
                        aria-label={`Reject ${inv.vendor}`}
                        title="Reject"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-hairline bg-surface text-muted transition-colors hover:border-danger-border hover:bg-danger-soft hover:text-danger-dark"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "recon" && (
          <div className="space-y-2">
            {openRecon.length === 0 ? (
              <div className="flex h-[260px] flex-col items-center justify-center rounded-[12px] border border-dashed border-hairline bg-canvas/50 text-center px-6">
                <p className="text-sm font-semibold text-ink">100% reconciled</p>
                <p className="mt-1 text-xs text-muted">
                  All {metrics.totalReconLines} HDFC bank statement lines are matched to books.
                </p>
              </div>
            ) : (
              openRecon.slice(0, 4).map((m) => {
                const bk = bankLines.find((b) => b.id === m.bankLineId);
                const br = m.bookEntryId
                  ? bookEntries.find((e) => e.id === m.bookEntryId)
                  : null;
                if (!bk) return null;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-canvas/45 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[12.5px] font-semibold text-ink">
                          {bk.description}
                        </p>
                        <Badge
                          tone={m.status === "suggested" ? "warning" : "clay"}
                          className="shrink-0 px-2 py-0 text-[10px]"
                        >
                          {m.status === "suggested" ? `${m.confidence}%` : "Open"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted tabular-nums">
                        {br
                          ? `${formatINR(bk.amount)} vs ${formatINR(br.amount)} · ${m.reason}`
                          : m.reason}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {m.status === "suggested" ? (
                        <button
                          type="button"
                          onClick={() => acceptReconMatch(m.id)}
                          className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-accent-border bg-accent-soft px-2.5 text-[11px] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
                        >
                          <Check className="h-3 w-3" /> Accept
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => createBookEntryForUnmatched(bk.id)}
                          className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-hairline-strong bg-surface px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                        >
                          <Plus className="h-3 w-3" /> Post
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "collections" && (
          <div className="space-y-2">
            {overdueAr.slice(0, 4).map((inv) => {
              const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
              const overdueDays = getArOverdueDays(inv);
              return (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-canvas/45 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-semibold text-ink">
                        {inv.customer}
                      </p>
                      <Badge
                        tone={overdueDays > 30 ? "danger" : "warning"}
                        className="shrink-0 px-2 py-0 text-[10px] tabular-nums"
                      >
                        {overdueDays}d overdue
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted tabular-nums">
                      {inv.invoiceNo} · {inv.lastReminderSent ? `Reminded via ${inv.lastReminderChannel}` : "No reminder sent yet"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[12.5px] font-semibold text-ink tabular-nums">
                      {formatINR(balance)}
                    </span>
                    <button
                      type="button"
                      onClick={() => sendArReminder(inv.id, "Email")}
                      className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-amber-border bg-amber-soft px-2.5 text-[11px] font-semibold text-amber transition-colors hover:bg-amber hover:text-white"
                    >
                      <Send className="h-3 w-3" /> Remind
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "compliance" && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-[12px] border border-success-border bg-success-soft/60 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-success-dark">
                  Eligible ITC
                </p>
                <p className="mt-0.5 text-sm font-bold text-ink tabular-nums" suppressHydrationWarning>
                  {formatINR(gst.eligibleItc)}
                </p>
              </div>
              <div className="rounded-[12px] border border-amber-border bg-amber-soft/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber">
                  Held ITC
                </p>
                <p className="mt-0.5 text-sm font-bold text-ink tabular-nums" suppressHydrationWarning>
                  {formatINR(gst.heldItc)}
                </p>
              </div>
              <div className="rounded-[12px] border border-clay-border bg-clay-soft/65 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-clay">
                  Blocked ITC
                </p>
                <p className="mt-0.5 text-sm font-bold text-ink tabular-nums" suppressHydrationWarning>
                  {formatINR(gst.blockedItc)}
                </p>
              </div>
            </div>
            <div className="rounded-[12px] border border-hairline bg-canvas/55 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted">Output GST</span>
                <span className="font-semibold text-ink tabular-nums" suppressHydrationWarning>
                  {formatINR(gst.outputGst)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-2">
                <span className="font-semibold text-ink">Net GST Payable (Output − Eligible ITC)</span>
                <span className="font-bold text-accent tabular-nums" suppressHydrationWarning>
                  {formatINR(gst.netGstPayable)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-2">
                <span className="text-muted">TDS Provision (194C / 194I / 194J)</span>
                <span className="font-semibold text-ink tabular-nums" suppressHydrationWarning>
                  {formatINR(tds.totalTds)}
                </span>
              </div>
            </div>
            <Link
              href="/compliance"
              className="flex items-center justify-between rounded-[11px] border border-accent-border bg-accent-soft/65 px-3.5 py-2.5 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
            >
              <span>Inspect GSTR-2B, TDS &amp; TallyPrime XML Export</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Live status footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-canvas/70 px-4 py-2.5 text-[11px] text-muted">
        <span className="tabular-nums" suppressHydrationWarning>
          Live sync: <strong className="font-semibold text-ink">{metrics.matchRate}%</strong> bank matched ·{" "}
          <strong className="font-semibold text-ink">{metrics.apCount}</strong> payables tracked
        </span>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
        >
          Open full workspace <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
