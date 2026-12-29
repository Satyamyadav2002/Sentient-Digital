"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2, XCircle, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { FilterBar } from "@/components/molecules/FilterBar";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { detectDynamicRiskFlags } from "@/lib/finance";
import { formatRelativeTime } from "@/lib/format";

const TYPE_LABEL: Record<string, string> = {
  "duplicate-invoice": "Duplicate Invoice",
  "bank-change": "Bank Change",
  "round-amount": "Round Amount",
  "duplicate-receipt": "Receipt / Policy Risk",
  "unusual-vendor": "Unverified Vendor",
};

export default function RiskWatchPage() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const riskFlags = useFinanceStore((s) => s.riskFlags);
  const setRiskFlagStatus = useFinanceStore((s) => s.setRiskFlagStatus);

  const [filter, setFilter] = useState("Open");

  const allFlags = useMemo(
    () => detectDynamicRiskFlags(apInvoices, expenses, riskFlags),
    [apInvoices, expenses, riskFlags]
  );

  const filtered = allFlags.filter((f) =>
    filter === "All" ? true : f.status === filter
  );

  const openCount = allFlags.filter((f) => f.status === "Open").length;
  const highCount = allFlags.filter((f) => f.status === "Open" && f.severity === "high").length;
  const confirmedCount = allFlags.filter((f) => f.status === "Confirmed Risk").length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="AI Anomaly & Fraud Watch"
        title="Risk flags &"
        italicAccent="review queue."
        description="Live checks across AP invoices and expense claims: duplicate bills, bank IFSC changes, round-amount outliers, unverified vendors (missing GSTIN), and duplicate claims."
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[16px] border border-amber-border bg-amber-soft/65 p-4">
            <p className="text-xs font-medium text-amber">Open Risk Flags</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{openCount}</p>
          </div>
          <div className="rounded-[16px] border border-danger-border bg-danger-soft/65 p-4">
            <p className="text-xs font-medium text-danger-dark">High Severity</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{highCount}</p>
          </div>
          <div className="rounded-[16px] border border-hairline bg-surface p-4">
            <p className="text-xs font-medium text-muted">Confirmed Risks</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{confirmedCount}</p>
          </div>
        </div>

        <div className="rounded-card border border-hairline bg-surface p-4">
          <FilterBar
            value={filter}
            onChange={setFilter}
            options={["Open", "Confirmed Risk", "Dismissed", "All"].map((s) => ({
              value: s,
              label: s,
              count:
                s === "All"
                  ? allFlags.length
                  : allFlags.filter((f) => f.status === s).length,
            }))}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No flags in this view"
            description="All detected anomalies have been reviewed. Try adding a duplicate invoice or missing-GSTIN bill in Payables to trigger live detection."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((flag) => (
              <div
                key={flag.id}
                className="flex flex-col gap-3 rounded-[16px] border border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={flag.severity === "high" ? "danger" : "warning"} dot>
                      <ShieldAlert className="h-3 w-3" />
                      {flag.severity === "high" ? "High Risk" : "Risk"}
                    </Badge>
                    <Badge tone="neutral">{TYPE_LABEL[flag.type] ?? flag.type}</Badge>
                    <Badge
                      tone={
                        flag.status === "Confirmed Risk"
                          ? "danger"
                          : flag.status === "Dismissed"
                          ? "success"
                          : "amber"
                      }
                    >
                      {flag.status}
                    </Badge>
                  </div>
                  <Link
                    href={flag.entityHref}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-accent"
                  >
                    {flag.title}
                    <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                  </Link>
                  <p className="text-xs text-muted">{flag.detail}</p>
                  <p className="text-[11px] text-subtle">{formatRelativeTime(flag.createdAt)}</p>
                </div>

                {flag.status === "Open" && (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setRiskFlagStatus(flag.id, "Dismissed", {
                          title: flag.title,
                          detail: flag.detail,
                          entityHref: flag.entityHref,
                          type: flag.type,
                          severity: flag.severity,
                        })
                      }
                    >
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setRiskFlagStatus(flag.id, "Confirmed Risk", {
                          title: flag.title,
                          detail: flag.detail,
                          entityHref: flag.entityHref,
                          type: flag.type,
                          severity: flag.severity,
                        })
                      }
                    >
                      Confirm Risk
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
