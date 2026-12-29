"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { computeCashflowForecast } from "@/lib/finance";
import { tokens } from "@/lib/tokens";
import { formatINR, formatINRCompact } from "@/lib/format";
import { ChartCard } from "@/components/molecules/ChartCard";
import { Skeleton } from "@/components/atoms/Skeleton";

export function CashflowForecast({ compact = false }: { compact?: boolean }) {
  const [collectionDelay, setCollectionDelay] = useState(0);
  const [paymentDelay, setPaymentDelay] = useState(0);
  const [mounted, setMounted] = useState(false);

  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const settings = useFinanceStore((s) => s.settings);

  useEffect(() => {
    setMounted(true);
  }, []);

  const forecast = useMemo(
    () =>
      computeCashflowForecast(
        { apInvoices, arInvoices, reconMatches, expenses, misSeries, settings },
        collectionDelay,
        paymentDelay
      ),
    [
      apInvoices,
      arInvoices,
      reconMatches,
      expenses,
      misSeries,
      settings,
      collectionDelay,
      paymentDelay,
    ]
  );

  const closingEnd = forecast.points[forecast.points.length - 1]?.closingCash ?? 0;

  return (
    <ChartCard
      title="13-week cashflow forecast"
      subtitle="Rolling projection from open AR/AP due dates + recurring run-rate"
      action={
        compact ? (
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            Full forecast
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            href="/settings"
            className="text-xs font-medium text-muted hover:text-accent"
          >
            Alert threshold: {formatINRCompact(forecast.threshold)}
          </Link>
        )
      }
    >
      {/* Alert banner when projected cash dips below threshold */}
      {forecast.belowThreshold && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 rounded-[14px] border border-danger-border bg-danger-soft/75 px-4 py-3 text-xs text-danger-dark">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Cash buffer alert:</strong> Projected cash drops to{" "}
              <strong className="tabular-nums">{formatINR(forecast.lowestCashBalance)}</strong>{" "}
              in <strong>{forecast.lowestCashWeek}</strong> — below your{" "}
              <strong className="tabular-nums">{formatINR(forecast.threshold)}</strong> threshold.
            </span>
          </div>
          <Link href="/receivables" className="font-semibold underline whitespace-nowrap">
            Accelerate AR →
          </Link>
        </div>
      )}

      {/* Key summary strip + What-if sliders */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
        <div className="grid grid-cols-3 gap-2.5 lg:col-span-6">
          <div className="rounded-[12px] border border-hairline bg-canvas p-3">
            <p className="text-[10.5px] font-medium text-muted">Opening Cash</p>
            <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
              {formatINRCompact(forecast.openingCash)}
            </p>
          </div>
          <div
            className={
              forecast.belowThreshold
                ? "rounded-[12px] border border-danger-border bg-danger-soft/50 p-3"
                : "rounded-[12px] border border-amber-border bg-amber-soft/50 p-3"
            }
          >
            <p className="text-[10.5px] font-medium text-muted">Lowest Cash</p>
            <p
              className="mt-0.5 text-sm font-bold text-ink tabular-nums"
              title={formatINR(forecast.lowestCashBalance)}
            >
              {formatINR(forecast.lowestCashBalance)}
            </p>
            <p className="truncate text-[10px] text-muted">{forecast.lowestCashWeek}</p>
          </div>
          <div className="rounded-[12px] border border-accent-border bg-accent-soft/55 p-3">
            <p className="text-[10.5px] font-medium text-accent">Week 13 Close</p>
            <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
              {formatINRCompact(closingEnd)}
            </p>
          </div>
        </div>

        <div className="space-y-2 lg:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block rounded-[12px] border border-hairline bg-canvas/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-ink-secondary">Collection delay</span>
                <span className="font-semibold text-accent tabular-nums">
                  +{collectionDelay}d
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={collectionDelay}
                onChange={(e) => setCollectionDelay(Number(e.target.value))}
                aria-label="Collection delay in days"
                className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-pill bg-hairline-strong accent-emerald-700"
              />
            </label>
            <label className="block rounded-[12px] border border-hairline bg-canvas/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-ink-secondary">Payment delay</span>
                <span className="font-semibold text-amber tabular-nums">
                  +{paymentDelay}d
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={paymentDelay}
                onChange={(e) => setPaymentDelay(Number(e.target.value))}
                aria-label="Payment delay in days"
                className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-pill bg-hairline-strong accent-amber-600"
              />
            </label>
          </div>
          {(collectionDelay !== 0 || paymentDelay !== 0) && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCollectionDelay(0);
                  setPaymentDelay(0);
                }}
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Reset sliders to baseline (0d / 0d)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chart */}
      <div className={compact ? "h-[240px] w-full" : "h-[300px] w-full"}>
        {!mounted ? (
          <Skeleton className="h-full w-full rounded-[14px]" />
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={forecast.points}
              margin={{ top: 10, right: 12, left: -4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={tokens.chart.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: tokens.chart.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatINRCompact(v)}
                tick={{ fill: tokens.chart.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  formatINR(value),
                  name === "inflow"
                    ? "Weekly Inflow"
                    : name === "outflow"
                    ? "Weekly Outflow"
                    : "Closing Cash",
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: `1px solid ${tokens.colors.hairline}`,
                  fontSize: 12,
                }}
              />
              <ReferenceLine
                y={forecast.threshold}
                stroke={tokens.colors.clay}
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Bar
                dataKey="inflow"
                isAnimationActive={false}
                fill={tokens.chart.teal}
                fillOpacity={0.72}
                radius={[4, 4, 0, 0]}
                barSize={14}
              />
              <Bar
                dataKey="outflow"
                isAnimationActive={false}
                fill={tokens.chart.secondary}
                fillOpacity={0.72}
                radius={[4, 4, 0, 0]}
                barSize={14}
              />
              <Line
                type="monotone"
                dataKey="closingCash"
                isAnimationActive={false}
                stroke={tokens.chart.primary}
                strokeWidth={2.5}
                dot={{ r: 3, fill: tokens.chart.primary }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-teal/75" /> Inflows
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-bright/75" /> Outflows
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-accent" /> Closing Balance
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t border-dashed border-clay" /> Alert Threshold ({formatINRCompact(forecast.threshold)})
        </span>
      </div>
    </ChartCard>
  );
}
