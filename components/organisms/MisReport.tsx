"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { Download, TrendingUp, Landmark, ReceiptText } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { buildMisCsv, computeMisSummary, MisPeriod } from "@/lib/finance";
import { CHART_PALETTE, tokens } from "@/lib/tokens";
import { downloadFile, formatINR, formatINRCompact } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { Amount } from "@/components/atoms/Amount";
import { Skeleton } from "@/components/atoms/Skeleton";
import { ChartCard } from "@/components/molecules/ChartCard";

export function MisReport() {
  const [period, setPeriod] = useState<MisPeriod>("quarter");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const summary = useMemo(
    () => computeMisSummary(misSeries, apInvoices, arInvoices, expenses, period),
    [misSeries, apInvoices, arInvoices, expenses, period]
  );

  const handleDownloadPack = () => {
    const csv = buildMisCsv(period, summary, companyName);
    downloadFile(
      `sentient-mis-${period}.csv`,
      csv,
      "text/csv;charset=utf-8"
    );
    pushToast({
      title: "MIS pack downloaded",
      description: `P&L, GST & monthly series (${period.toUpperCase()}) saved as CSV`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-5">
      {/* Period switcher + export */}
      <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 card-bevel sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={period === "month"} onClick={() => setPeriod("month")}>
            This month
          </Chip>
          <Chip active={period === "quarter"} onClick={() => setPeriod("quarter")}>
            Quarter (Q3)
          </Chip>
          <Chip active={period === "fy"} onClick={() => setPeriod("fy")}>
            Full FY 2026-27
          </Chip>
        </div>
        <Button
          size="sm"
          leftIcon={<Download className="h-4 w-4" />}
          onClick={handleDownloadPack}
        >
          Download MIS pack
        </Button>
      </div>

      {/* P&L + GST Summary Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCard
          title="Profit & Loss Summary"
          subtitle="Computed from FY seed + live AP/AR & expense changes"
          className="lg:col-span-7"
          action={<TrendingUp className="h-5 w-5 text-accent" />}
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-5">
            <div className="rounded-[14px] border border-accent-border/80 bg-gradient-to-br from-accent-soft/80 to-forest-soft/40 p-3.5">
              <p className="text-[11px] font-semibold text-accent">Revenue</p>
              <Amount value={summary.revenue} compact className="mt-1 block text-lg font-bold text-ink" />
            </div>
            <div className="rounded-[14px] border border-amber-border/85 bg-gradient-to-br from-amber-soft/85 to-surface p-3.5">
              <p className="text-[11px] font-semibold text-amber">COGS</p>
              <Amount value={summary.cogs} compact className="mt-1 block text-lg font-bold text-ink" />
            </div>
            <div className="rounded-[14px] border border-clay-border/80 bg-gradient-to-br from-clay-soft/70 to-surface p-3.5">
              <p className="text-[11px] font-semibold text-clay">Opex</p>
              <Amount value={summary.opex} compact className="mt-1 block text-lg font-bold text-ink" />
            </div>
            <div className="rounded-[14px] border border-success-border bg-gradient-to-br from-success-soft/85 to-teal-soft/50 p-3.5">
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
          subtitle="Output tax liability vs eligible input tax credit (ITC)"
          className="lg:col-span-5"
          action={<Landmark className="h-5 w-5 text-amber" />}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-[14px] border border-hairline bg-canvas p-3.5">
              <div>
                <p className="text-xs font-medium text-muted">Output GST (Sales)</p>
                <p className="text-[11px] text-subtle">GSTR-1 liability</p>
              </div>
              <Amount value={summary.outputGst} className="text-base font-semibold text-ink" />
            </div>
            <div className="flex items-center justify-between rounded-[14px] border border-hairline bg-canvas p-3.5">
              <div>
                <p className="text-xs font-medium text-muted">Input Tax Credit (ITC)</p>
                <p className="text-[11px] text-subtle">GSTR-2B matched</p>
              </div>
              <Amount value={summary.inputGst} className="text-base font-semibold text-success-dark" />
            </div>
            <div className="flex items-center justify-between rounded-[14px] border border-accent-border bg-accent-soft/50 p-4">
              <div className="flex items-center gap-2.5">
                <ReceiptText className="h-5 w-5 text-accent" />
                <div>
                  <p className="text-xs font-semibold text-ink">Net GST Payable</p>
                  <p className="text-[11px] text-muted">Output minus ITC</p>
                </div>
              </div>
              <Amount value={summary.netGstPayable} className="text-lg font-bold text-accent" />
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Charts row */}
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
                      boxShadow: tokens.shadow.lift,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    isAnimationActive={false}
                    fill={tokens.chart.primary}
                    radius={[7, 7, 0, 0]}
                  />
                  <Bar
                    dataKey="spend"
                    isAnimationActive={false}
                    fill={tokens.chart.secondary}
                    radius={[7, 7, 0, 0]}
                  />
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
    </div>
  );
}
