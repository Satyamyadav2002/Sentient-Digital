"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useFinanceStore } from "@/lib/store";
import { tokens } from "@/lib/tokens";
import { formatINR, formatINRCompact } from "@/lib/format";
import { ChartCard } from "@/components/molecules/ChartCard";
import { Chip } from "@/components/atoms/Chip";
import { Amount } from "@/components/atoms/Amount";
import { Skeleton } from "@/components/atoms/Skeleton";

export function CashflowChart() {
  const [range, setRange] = useState<"6m" | "12m">("12m");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const apInvoices = useFinanceStore((s) => s.apInvoices);

  const liveInflowBonus = arInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const liveOutflowBonus = apInvoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.totalAmount, 0);

  const fullData = misSeries.map((pt, idx) =>
    idx === misSeries.length - 1
      ? {
          ...pt,
          inflow: pt.inflow + Math.round(liveInflowBonus * 0.1),
          outflow: pt.outflow + Math.round(liveOutflowBonus * 0.1),
        }
      : pt
  );

  const data = range === "6m" ? fullData.slice(-6) : fullData;
  const totalIn = data.reduce((s, d) => s + d.inflow, 0);
  const totalOut = data.reduce((s, d) => s + d.outflow, 0);
  const net = totalIn - totalOut;

  return (
    <ChartCard
      title="Cashflow trend"
      subtitle="Monthly bank inflow vs vendor & operating outflow (INR)"
      action={
        <div className="flex items-center gap-1 rounded-pill border border-hairline bg-canvas p-1">
          <Chip
            active={range === "6m"}
            onClick={() => setRange("6m")}
            className={range === "6m" ? "py-1" : "border-transparent bg-transparent py-1 hover:bg-surface"}
          >
            6M
          </Chip>
          <Chip
            active={range === "12m"}
            onClick={() => setRange("12m")}
            className={range === "12m" ? "py-1" : "border-transparent bg-transparent py-1 hover:bg-surface"}
          >
            12M
          </Chip>
        </div>
      }
    >
      {/* Emerald & amber inline summary pills */}
      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-[14px] border border-accent-border/80 bg-gradient-to-br from-accent-soft to-forest-soft/50 px-3.5 py-2.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-accent">
            <span className="h-2 w-2 rounded-pill bg-gradient-to-r from-accent to-forest" />
            Total Inflow
          </p>
          <Amount value={totalIn} compact className="mt-0.5 block text-sm font-bold text-ink" />
        </div>
        <div className="rounded-[14px] border border-amber-border/85 bg-gradient-to-br from-amber-soft to-warning-soft/50 px-3.5 py-2.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber">
            <span className="h-2 w-2 rounded-pill bg-gradient-to-r from-amber-bright to-amber" />
            Total Outflow
          </p>
          <Amount value={totalOut} compact className="mt-0.5 block text-sm font-bold text-ink" />
        </div>
        <div className="rounded-[14px] border border-success-border bg-gradient-to-br from-success-soft to-teal-soft/60 px-3.5 py-2.5">
          <p className="text-[10.5px] font-semibold text-success-dark">Net Surplus</p>
          <Amount value={net} compact signed className="mt-0.5 block text-sm font-bold text-success-dark" />
        </div>
      </div>

      <div className="h-[260px] w-full">
        {!mounted ? (
          <Skeleton className="h-full w-full rounded-[14px]" />
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
              <defs>
                <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={tokens.chart.primary} stopOpacity={0.32} />
                  <stop offset="65%" stopColor={tokens.chart.teal} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={tokens.chart.primary} stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={tokens.chart.secondary} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={tokens.chart.warning} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke={tokens.chart.grid} vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: tokens.chart.axis, fontSize: 11.5 }}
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
                formatter={(value: number, name: string) => [
                  formatINR(value),
                  name === "inflow" ? "Inflow" : "Outflow",
                ]}
                contentStyle={{
                  borderRadius: 14,
                  border: `1px solid ${tokens.colors.hairline}`,
                  boxShadow: tokens.shadow.lift,
                  backgroundColor: tokens.colors.surface,
                  fontSize: 12,
                  padding: "10px 14px",
                }}
              />
              <Area
                type="monotone"
                dataKey="inflow"
                isAnimationActive={false}
                stroke={tokens.chart.primary}
                strokeWidth={2.5}
                activeDot={{ r: 5, fill: tokens.chart.primary, strokeWidth: 2, stroke: tokens.colors.surface }}
                fill="url(#inflowGrad)"
              />
              <Area
                type="monotone"
                dataKey="outflow"
                isAnimationActive={false}
                stroke={tokens.chart.secondary}
                strokeWidth={2.2}
                activeDot={{ r: 5, fill: tokens.chart.secondary, strokeWidth: 2, stroke: tokens.colors.surface }}
                fill="url(#outflowGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </ChartCard>
  );
}
