"use client";

import React from "react";
import { Wallet, CalendarClock, AlertCircle, GitCompareArrows } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { computeDashboardMetrics } from "@/lib/finance";
import { formatINR } from "@/lib/format";
import { StatCard } from "@/components/molecules/StatCard";

export function KpiRow() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const baseCashBalance = useFinanceStore((s) => s.settings.baseCashBalance);
  const expenses = useFinanceStore((s) => s.expenses);

  const metrics = computeDashboardMetrics({
    apInvoices,
    arInvoices,
    reconMatches,
    expenses,
    settings: { baseCashBalance },
  });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Cash Position"
        value={metrics.cashPosition}
        format="currency"
        delta="+11.4% MoM"
        deltaTone="success"
        subtitle="Operating + reserve"
        accent="emerald"
        sparkline={[62, 68, 65, 74, 79, 86]}
        icon={<Wallet className="h-5 w-5" />}
      />
      <StatCard
        label="Payables Due (≤7d)"
        value={metrics.payablesDue7dAmount}
        format="currency"
        delta={
          metrics.payablesOverdueCount > 0
            ? `${metrics.payablesOverdueCount} overdue (${formatINR(metrics.payablesOverdueAmount)})`
            : `${metrics.payablesDue7dCount} due ≤7d`
        }
        deltaTone={
          metrics.payablesOverdueCount > 0
            ? "danger"
            : metrics.payablesDue7dCount > 3
            ? "warning"
            : "neutral"
        }
        subtitle={`Due ≤7d: ${metrics.payablesDue7dCount} · Overdue: ${metrics.payablesOverdueCount}`}
        accent="warning"
        sparkline={[52, 48, 61, 44, 57, 42]}
        icon={<CalendarClock className="h-5 w-5" />}
      />
      <StatCard
        label="Overdue Receivables"
        value={metrics.overdueAr}
        format="currency"
        delta={`${metrics.overdueArCount} accounts`}
        deltaTone={metrics.overdueArCount > 0 ? "danger" : "success"}
        subtitle="Reminders ready"
        accent="danger"
        sparkline={[78, 72, 68, 64, 59, 54]}
        icon={<AlertCircle className="h-5 w-5" />}
      />
      <StatCard
        label="Auto-Match Rate"
        value={metrics.matchRate}
        format="percent"
        delta={`${metrics.matchedLines}/${metrics.totalReconLines} lines`}
        deltaTone={metrics.matchRate >= 80 ? "success" : "warning"}
        subtitle="HDFC current A/c"
        accent="amber"
        sparkline={[54, 60, 62, 67, 72, metrics.matchRate]}
        icon={<GitCompareArrows className="h-5 w-5" />}
      />
    </div>
  );
}
