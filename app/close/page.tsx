"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, X, Plus, CheckCircle2, Circle } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Amount } from "@/components/atoms/Amount";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/atoms/Modal";
import { useFinanceStore } from "@/lib/store";
import { AP_CATEGORIES, computeDashboardMetrics, computeMisSummary } from "@/lib/finance";
import { tokens } from "@/lib/tokens";
import { formatINR } from "@/lib/format";
import { ApCategory } from "@/lib/types";

export default function MonthEndClosePage() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const accruals = useFinanceStore((s) => s.accruals);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const settings = useFinanceStore((s) => s.settings);
  const closeTaskOverrides = useFinanceStore((s) => s.closeTaskOverrides);

  const toggleCloseTask = useFinanceStore((s) => s.toggleCloseTask);
  const proposeAccrual = useFinanceStore((s) => s.proposeAccrual);
  const setAccrualStatus = useFinanceStore((s) => s.setAccrualStatus);

  const [accrualOpen, setAccrualOpen] = useState(false);
  const [form, setForm] = useState({
    vendor: "",
    category: "Software" as ApCategory,
    description: "",
    amount: "",
  });

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        apInvoices,
        arInvoices,
        reconMatches,
        expenses,
        settings,
      }),
    [apInvoices, arInvoices, reconMatches, expenses, settings]
  );

  const mis = useMemo(
    () => computeMisSummary(misSeries, apInvoices, arInvoices, expenses, "month"),
    [misSeries, apInvoices, arInvoices, expenses]
  );

  const proposedAccrualsCount = accruals.filter((a) => a.status === "Proposed").length;

  const tasks = [
    {
      id: "chk-recon",
      label: "Bank reconciliation completed (≥90% matched)",
      detail: `Currently ${metrics.matchRate}% (${metrics.matchedLines}/${metrics.totalReconLines} HDFC lines matched)`,
      autoDone: metrics.matchRate >= 90,
      href: "/reconciliation",
    },
    {
      id: "chk-approvals",
      label: "All AP & expense approvals cleared",
      detail: `${metrics.pendingApCount} AP bills · ${metrics.pendingExpenseCount} expenses still pending`,
      autoDone: metrics.pendingApCount === 0 && metrics.pendingExpenseCount === 0,
      href: "/approvals",
    },
    {
      id: "chk-gst",
      label: "Monthly GST & ITC computed",
      detail: `Net GST Payable ${formatINR(mis.netGstPayable)} (Output − Eligible ITC)`,
      autoDone: mis.outputGst > 0,
      href: "/reports?tab=compliance",
    },
    {
      id: "chk-accruals",
      label: "Month-end accruals reviewed",
      detail: `${proposedAccrualsCount} proposed accrual(s) pending decision`,
      autoDone: proposedAccrualsCount === 0 && accruals.length > 0,
      href: "#accruals",
    },
    {
      id: "chk-mis",
      label: "CFO MIS pack reviewed & sign-off",
      detail: "Manual close sign-off for Dec 2026 books",
      autoDone: false,
      href: "/reports",
    },
  ];

  const resolvedTasks = tasks.map((t) => ({
    ...t,
    done: closeTaskOverrides[t.id] !== undefined ? closeTaskOverrides[t.id] : t.autoDone,
  }));
  const doneCount = resolvedTasks.filter((t) => t.done).length;
  const pct = Math.round((doneCount / resolvedTasks.length) * 100);
  const radius = 38;
  const circ = 2 * Math.PI * radius;

  const handlePropose = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(form.amount) || 0;
    if (!form.vendor.trim() || !form.description.trim() || amt <= 0) return;
    proposeAccrual({
      vendor: form.vendor,
      category: form.category,
      description: form.description,
      amount: amt,
    });
    setAccrualOpen(false);
    setForm({ vendor: "", category: "Software", description: "", amount: "" });
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Month-End Close Agent"
        title="Close checklist &"
        italicAccent="accruals."
        description="Auto-checked month-end tasks linked directly to your live reconciliation, approval queue, GST computation, and accrual journal proposals."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setAccrualOpen(true)}
          >
            Propose accrual
          </Button>
        }
      />

      <div className="space-y-5">
        {/* Progress card */}
        <div className="flex flex-col gap-5 rounded-card border border-hairline bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={tokens.colors.hairline}
                  strokeWidth="9"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={tokens.colors.emerald}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - pct / 100)}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xl font-bold text-ink tabular-nums">
                {pct}%
              </span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Dec 2026 Close Readiness
              </h2>
              <p className="text-xs text-muted">
                {doneCount} of {resolvedTasks.length} tasks cleared · Target close Day 5
              </p>
            </div>
          </div>
          <Badge tone={pct === 100 ? "success" : "amber"} dot>
            {pct === 100 ? "Ready to lock period" : "In progress"}
          </Badge>
        </div>

        {/* Checklist */}
        <section className="overflow-hidden rounded-card border border-hairline bg-surface divide-y divide-hairline">
          {resolvedTasks.map((t) => (
            <div
              key={t.id}
              className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <button
                type="button"
                onClick={() => toggleCloseTask(t.id)}
                className="flex items-start gap-3 text-left"
              >
                {t.done ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-hairline-strong" />
                )}
                <div>
                  <p className={t.done ? "text-sm font-medium text-muted line-through" : "text-sm font-semibold text-ink"}>
                    {t.label}
                  </p>
                  <p className="text-xs text-muted">{t.detail}</p>
                </div>
              </button>
              <Link
                href={t.href}
                className="text-xs font-semibold text-accent hover:underline shrink-0"
              >
                Open module →
              </Link>
            </div>
          ))}
        </section>

        {/* Accrual proposals */}
        <section id="accruals" className="scroll-mt-24 rounded-card border border-hairline bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Proposed Month-End Accruals ({accruals.length})
              </h2>
              <p className="text-xs text-muted">
                Unbilled liabilities estimated before locking Dec 2026 books.
              </p>
            </div>
            <Amount
              value={accruals.filter((a) => a.status !== "Rejected").reduce((s, a) => s + a.amount, 0)}
              className="text-sm font-semibold text-ink"
            />
          </div>

          <div className="divide-y divide-hairline">
            {accruals.map((acc) => (
              <div
                key={acc.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{acc.vendor}</span>
                    <Badge tone="neutral">{acc.category}</Badge>
                    <Badge
                      tone={
                        acc.status === "Approved"
                          ? "success"
                          : acc.status === "Rejected"
                          ? "danger"
                          : "amber"
                      }
                    >
                      {acc.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted mt-0.5">{acc.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Amount value={acc.amount} className="text-sm font-semibold text-ink" />
                  {acc.status === "Proposed" && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setAccrualStatus(acc.id, "Rejected")}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                        onClick={() => setAccrualStatus(acc.id, "Approved")}
                      >
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={accrualOpen}
        onClose={() => setAccrualOpen(false)}
        title="Propose month-end accrual"
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAccrualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="propose-accrual-form">
              Add proposal
            </Button>
          </>
        }
      >
        <form id="propose-accrual-form" onSubmit={handlePropose} className="space-y-3">
          <Input
            label="Vendor"
            required
            value={form.vendor}
            onChange={(e) => setForm({ ...form, vendor: e.target.value })}
            placeholder="e.g. CloudPeak Infra"
          />
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as ApCategory })}
            options={AP_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Input
            label="Estimated amount (₹)"
            type="number"
            min={1}
            required
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
          <Input
            label="Basis / description"
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Unbilled usage Dec 20–31"
          />
        </form>
      </Modal>
    </AppShell>
  );
}
