"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Download, TrendingUp, Landmark, ReceiptText, CheckCircle2, Send } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  buildComplianceCsv,
  buildMisCsv,
  computeBudgetVariance,
  computeMisSummary,
  computeTdsRegister,
  MisPeriod,
} from "@/lib/finance";
import { CHART_PALETTE, tokens } from "@/lib/tokens";
import { downloadFile, formatINR, formatINRCompact, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Chip } from "@/components/atoms/Chip";
import { Amount } from "@/components/atoms/Amount";
import { Skeleton } from "@/components/atoms/Skeleton";
import { ChartCard } from "@/components/molecules/ChartCard";
import { CashflowForecast } from "@/components/organisms/CashflowForecast";

type ReportTab = "overview" | "forecast" | "budgets" | "compliance";

export function MisReport() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams?.get("tab");
  const [reportTab, setReportTab] = useState<ReportTab>(
    initialTabParam === "compliance"
      ? "compliance"
      : initialTabParam === "forecast"
      ? "forecast"
      : initialTabParam === "budgets"
      ? "budgets"
      : "overview"
  );
  const [period, setPeriod] = useState<MisPeriod>("quarter");
  const [mounted, setMounted] = useState(false);

  const misSeries = useFinanceStore((s) => s.misSeries);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const complianceFilings = useFinanceStore((s) => s.complianceFilings);
  const itcMismatches = useFinanceStore((s) => s.itcMismatches);
  const budgets = useFinanceStore((s) => s.budgets);
  const updateBudget = useFinanceStore((s) => s.updateBudget);
  const requestItcCorrection = useFinanceStore((s) => s.requestItcCorrection);
  const markFilingFiled = useFinanceStore((s) => s.markFilingFiled);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const pushToast = useFinanceStore((s) => s.pushToast);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (
      initialTabParam === "compliance" ||
      initialTabParam === "forecast" ||
      initialTabParam === "budgets" ||
      initialTabParam === "overview"
    ) {
      setReportTab(initialTabParam);
    }
  }, [initialTabParam]);

  const summary = useMemo(
    () => computeMisSummary(misSeries, apInvoices, arInvoices, expenses, period),
    [misSeries, apInvoices, arInvoices, expenses, period]
  );
  const tds = useMemo(
    () => computeTdsRegister(apInvoices, paymentRuns),
    [apInvoices, paymentRuns]
  );
  const budgetRows = useMemo(
    () => computeBudgetVariance(budgets, apInvoices, expenses),
    [budgets, apInvoices, expenses]
  );

  const tdsBySection = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of tds.rows) {
      if (r.tdsAmount <= 0) continue;
      map.set(r.section, (map.get(r.section) ?? 0) + r.tdsAmount);
    }
    return Array.from(map.entries()).map(([section, amount]) => ({ section, amount }));
  }, [tds.rows]);

  const handleDownloadPack = () => {
    const csv = buildMisCsv(period, summary, companyName);
    downloadFile(`sentient-mis-${period}.csv`, csv, "text/csv;charset=utf-8");
    pushToast({
      title: "MIS pack downloaded",
      description: `P&L, GST & monthly series (${period.toUpperCase()}) saved as CSV`,
      tone: "success",
    });
  };

  const handleDownloadCompliance = () => {
    const csv = buildComplianceCsv(complianceFilings, itcMismatches, tds.rows);
    downloadFile("sentient-compliance-summary.csv", csv, "text/csv;charset=utf-8");
    pushToast({
      title: "Compliance CSV downloaded",
      description: "Filings calendar, ITC mismatches & TDS register saved",
      tone: "success",
    });
  };

  return (
    <div className="space-y-5">
      {/* Main section tabs + period switcher */}
      <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          <Chip active={reportTab === "overview"} onClick={() => setReportTab("overview")}>
            P&amp;L &amp; MIS Overview
          </Chip>
          <Chip active={reportTab === "forecast"} onClick={() => setReportTab("forecast")}>
            13-Week Forecast
          </Chip>
          <Chip active={reportTab === "budgets"} onClick={() => setReportTab("budgets")}>
            Budget vs Actual
          </Chip>
          <Chip active={reportTab === "compliance"} onClick={() => setReportTab("compliance")}>
            TDS &amp; Compliance
          </Chip>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reportTab === "compliance" ? (
            <Button
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownloadCompliance}
            >
              Download compliance CSV
            </Button>
          ) : (
            <>
              {reportTab === "overview" && (
                <div className="flex items-center gap-1 rounded-pill border border-hairline bg-canvas p-0.5">
                  <Chip active={period === "month"} onClick={() => setPeriod("month")} className="py-1">
                    Month
                  </Chip>
                  <Chip active={period === "quarter"} onClick={() => setPeriod("quarter")} className="py-1">
                    Q3
                  </Chip>
                  <Chip active={period === "fy"} onClick={() => setPeriod("fy")} className="py-1">
                    FY
                  </Chip>
                </div>
              )}
              <Button
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownloadPack}
              >
                Download MIS pack
              </Button>
            </>
          )}
        </div>
      </div>

      {reportTab === "forecast" && <CashflowForecast />}

      {reportTab === "budgets" && (
        <ChartCard
          title="Budget vs Actual & variance commentary"
          subtitle="Adjust monthly budgets inline to recompute variance & live Hinglish commentary"
        >
          <div className="space-y-4">
            {budgetRows.map((row) => {
              const over = row.variance > 0;
              const pctBar = row.budget > 0 ? Math.min(100, Math.round((row.actual / row.budget) * 100)) : 0;
              return (
                <div
                  key={row.category}
                  className="rounded-[14px] border border-hairline bg-canvas/55 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{row.category}</span>
                      <Badge tone={over ? "danger" : "success"}>
                        {over ? `+${row.variancePct}% over` : `${Math.abs(row.variancePct)}% under`}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      <span className="text-muted">
                        Actual: <strong className="text-ink">{formatINR(row.actual)}</strong>
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-muted">
                        Budget:
                        <input
                          key={`${row.category}-${row.budget}`}
                          type="number"
                          min={0}
                          step={5000}
                          defaultValue={row.budget}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val !== row.budget) {
                              updateBudget(row.category, val);
                            }
                          }}
                          className="h-7 w-24 rounded-lg border border-hairline-strong bg-surface px-2 text-xs font-semibold text-ink tabular-nums"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-pill bg-surface-subtle">
                    <div
                      className={over ? "h-full rounded-pill bg-danger" : "h-full rounded-pill bg-accent"}
                      style={{ width: `${pctBar}%` }}
                    />
                  </div>
                  <p className="text-xs text-ink-secondary">{row.commentary}</p>
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}

      {reportTab === "compliance" && (
        <div className="space-y-5">
          {/* TDS Payable by Section */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCard
              title="TDS payable by section"
              subtitle="Live calculation from payables ledger & payment runs (194C / 194I / 194J)"
              className="lg:col-span-5"
            >
              <div className="space-y-2.5">
                {tdsBySection.length === 0 ? (
                  <p className="text-xs text-muted">No TDS deductions triggered in current dataset.</p>
                ) : (
                  tdsBySection.map((row) => (
                    <div
                      key={row.section}
                      className="flex items-center justify-between rounded-[12px] border border-hairline bg-canvas px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-ink">{row.section}</span>
                      <Amount value={row.amount} className="font-semibold text-amber" />
                    </div>
                  ))
                )}
                <div className="flex items-center justify-between rounded-[12px] border border-amber-border bg-amber-soft/60 px-4 py-3 text-sm">
                  <span className="font-semibold text-ink">Total AP TDS Preview</span>
                  <Amount value={tds.totalTds} className="font-bold text-amber" />
                </div>
                <Link
                  href="/compliance"
                  className="inline-block text-xs font-semibold text-accent hover:underline"
                >
                  Open full TDS register &amp; TallyPrime XML export →
                </Link>
              </div>
            </ChartCard>

            {/* Filing Calendar */}
            <ChartCard
              title="GST & TDS filing calendar"
              subtitle="Simulated statutory due dates (Nov–Jan FY 2026-27)"
              className="lg:col-span-7"
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-muted uppercase tracking-wider text-[10px]">
                      <th className="py-2 pr-3">Return</th>
                      <th className="py-2 px-2">Period</th>
                      <th className="py-2 px-2">Due Date</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 pl-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/70">
                    {complianceFilings.map((f) => (
                      <tr key={f.id}>
                        <td className="py-2.5 pr-3 font-semibold text-ink">{f.returnType}</td>
                        <td className="py-2.5 px-2 text-ink-secondary">{f.period}</td>
                        <td className="py-2.5 px-2 text-muted tabular-nums">
                          {formatShortDate(f.dueDate)}
                        </td>
                        <td className="py-2.5 px-2">
                          <Badge
                            tone={
                              f.status === "Filed"
                                ? "success"
                                : f.status === "Overdue"
                                ? "danger"
                                : "warning"
                            }
                            dot
                          >
                            {f.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          {f.status === "Filed" ? (
                            <span className="text-[10.5px] text-subtle tabular-nums">
                              {f.reference}
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              leftIcon={<CheckCircle2 className="h-3 w-3" />}
                              onClick={() => markFilingFiled(f.id)}
                            >
                              Mark filed
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          </div>

          {/* ITC Mismatches */}
          <ChartCard
            title="GSTR-2B ITC mismatches"
            subtitle="Request supplier corrections directly — updates audit trail & activity log"
          >
            <div className="divide-y divide-hairline">
              {itcMismatches.map((mm) => (
                <div
                  key={mm.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {mm.invoiceId ? (
                        <Link
                          href={`/invoices/${mm.invoiceId}`}
                          className="text-sm font-semibold text-ink hover:text-accent"
                        >
                          {mm.vendor} · {mm.invoiceNo}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-ink">
                          {mm.vendor} · {mm.invoiceNo}
                        </span>
                      )}
                      <Badge
                        tone={
                          mm.status === "Open"
                            ? "danger"
                            : mm.status === "Correction Requested"
                            ? "warning"
                            : "success"
                        }
                      >
                        {mm.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">
                      GSTIN {mm.gstin} · {mm.reason}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Amount value={mm.diffAmount} className="text-sm font-semibold text-clay" />
                    {mm.status === "Open" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Send className="h-3 w-3" />}
                        onClick={() => requestItcCorrection(mm.id)}
                      >
                        Request vendor correction
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-warning-dark">Requested</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      )}

      {reportTab === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCard
              title="Profit & Loss Summary"
              subtitle="Computed from FY seed + live AP/AR & expense changes"
              className="lg:col-span-7"
              action={<TrendingUp className="h-5 w-5 text-accent" />}
            >
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-5">
                <div className="rounded-[14px] border border-accent-border/80 bg-accent-soft/65 p-3.5">
                  <p className="text-[11px] font-semibold text-accent">Revenue</p>
                  <Amount value={summary.revenue} compact className="mt-1 block text-lg font-bold text-ink" />
                </div>
                <div className="rounded-[14px] border border-amber-border/85 bg-amber-soft/75 p-3.5">
                  <p className="text-[11px] font-semibold text-amber">COGS</p>
                  <Amount value={summary.cogs} compact className="mt-1 block text-lg font-bold text-ink" />
                </div>
                <div className="rounded-[14px] border border-clay-border/80 bg-clay-soft/65 p-3.5">
                  <p className="text-[11px] font-semibold text-clay">Opex</p>
                  <Amount value={summary.opex} compact className="mt-1 block text-lg font-bold text-ink" />
                </div>
                <div className="rounded-[14px] border border-success-border bg-success-soft/75 p-3.5">
                  <p className="text-[11px] font-semibold text-success-dark">Net Profit</p>
                  <Amount value={summary.netProfit} compact className="mt-1 block text-lg font-bold text-success-dark" />
                </div>
              </div>

              <div className="space-y-2 text-sm border-t border-hairline pt-4">
                <div className="flex justify-between">
                  <span className="text-muted">Gross Profit (Revenue − COGS)</span>
                  <Amount value={summary.grossProfit} className="font-semibold text-ink" />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Operating Margin (Net %)</span>
                  <span className="font-semibold text-accent tabular-nums">
                    {summary.marginPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </ChartCard>

            <ChartCard
              title="GST Compliance Summary"
              subtitle="Single source of truth — Net GST subtracts Eligible ITC only"
              className="lg:col-span-5"
              action={<Landmark className="h-5 w-5 text-amber" />}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-[14px] border border-hairline bg-canvas p-3">
                  <div>
                    <p className="text-xs font-medium text-muted">Output GST</p>
                    <p className="text-[11px] text-subtle">GSTR-1 liability</p>
                  </div>
                  <Amount value={summary.outputGst} className="text-base font-semibold text-ink" />
                </div>
                <div className="flex items-center justify-between rounded-[14px] border border-success-border bg-success-soft/50 p-3">
                  <div>
                    <p className="text-xs font-medium text-success-dark">Eligible ITC</p>
                    <p className="text-[11px] text-muted">Valid GSTIN + 3-way matched</p>
                  </div>
                  <Amount value={summary.eligibleItc} className="text-base font-semibold text-success-dark" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[12px] border border-amber-border bg-amber-soft/55 px-3 py-2">
                    <p className="text-[11px] font-medium text-amber">Held ITC</p>
                    <Amount value={summary.heldItc} className="text-sm font-semibold text-ink" />
                    <p className="text-[10px] text-muted">Variance / missing 2B</p>
                  </div>
                  <div className="rounded-[12px] border border-clay-border bg-clay-soft/55 px-3 py-2">
                    <p className="text-[11px] font-medium text-clay">Blocked ITC</p>
                    <Amount value={summary.blockedItc} className="text-sm font-semibold text-ink" />
                    <p className="text-[10px] text-muted">GSTIN / Sec 17(5)</p>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-[14px] border border-accent-border bg-accent-soft/55 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <ReceiptText className="h-5 w-5 text-accent" />
                    <div>
                      <p className="text-xs font-semibold text-ink">Net GST Payable</p>
                      <p className="text-[11px] text-muted">Output − Eligible ITC</p>
                    </div>
                  </div>
                  <Amount value={summary.netGstPayable} className="text-lg font-bold text-accent" />
                </div>
                <Link
                  href="/compliance"
                  className="inline-block text-xs font-semibold text-accent hover:underline"
                >
                  Open GST &amp; TDS Hub (identical figures) →
                </Link>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCard
              title="Revenue vs total spend"
              subtitle="Monthly trend for selected reporting window"
              className="lg:col-span-7"
            >
              <div className="h-[290px] w-full">
                {!mounted ? (
                  <Skeleton className="h-full w-full rounded-[14px]" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={summary.sliced.map((p) => ({
                        ...p,
                        spend: p.cogs + p.opex,
                      }))}
                      margin={{ top: 10, right: 8, left: -8, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={tokens.chart.grid} vertical={false} />
                      <XAxis
                        dataKey="shortLabel"
                        tick={{ fill: tokens.chart.axis, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => formatINRCompact(v)}
                        tick={{ fill: tokens.chart.axis, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={56}
                      />
                      <Tooltip
                        formatter={(v: number, name: string) => [
                          formatINR(v),
                          name === "revenue" ? "Revenue" : "Total Spend",
                        ]}
                        contentStyle={{
                          borderRadius: 14,
                          border: `1px solid ${tokens.colors.hairline}`,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="revenue" isAnimationActive={false} fill={tokens.chart.primary} radius={[7, 7, 0, 0]} />
                      <Bar dataKey="spend" isAnimationActive={false} fill={tokens.chart.secondary} radius={[7, 7, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </ChartCard>

            <ChartCard
              title="Expense by category"
              subtitle="Live AP invoices + employee claims breakdown"
              className="lg:col-span-5"
            >
              <div className="h-[220px] w-full">
                {!mounted ? (
                  <Skeleton className="h-full w-full rounded-[14px]" />
                ) : summary.categoryData.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-[14px] border border-dashed border-hairline text-xs text-muted">
                    No active expenses for this period
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                      <Pie
                        data={summary.categoryData}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={false}
                        innerRadius={56}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {summary.categoryData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: number) => formatINR(v)}
                        contentStyle={{
                          borderRadius: 12,
                          border: `1px solid ${tokens.colors.hairline}`,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {summary.categoryData.slice(0, 6).map((c, idx) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate text-muted">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-pill"
                        style={{
                          backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                        }}
                      />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <Amount value={c.value} compact className="font-medium text-ink" />
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
