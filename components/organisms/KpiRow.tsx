"use client";

import React from "react";
import { Wallet, CalendarClock, AlertCircle, GitCompareArrows } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { daysBetween, DEMO_TODAY } from "@/lib/finance";
import { StatCard } from "@/components/molecules/StatCard";

export function KpiRow() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const baseCashBalance = useFinanceStore((s) => s.settings.baseCashBalance);
  const expenses = useFinanceStore((s) => s.expenses);

  const collected = arInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const paidOut = apInvoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.totalAmount, 0);
  const reimbursed = expenses
    .filter((e) => e.status === "Reimbursed")
    .reduce((s, e) => s + e.amount, 0);
  const cashPosition = baseCashBalance + collected - paidOut - reimbursed;

  const payablesDueWeek = apInvoices
    .filter((i) => i.status !== "Paid" && i.status !== "Rejected")
    .filter((i) => daysBetween(DEMO_TODAY, i.dueDate) <= 7)
    .reduce((s, i) => s + i.totalAmount, 0);
  const payablesDueCount = apInvoices
    .filter((i) => i.status !== "Paid" && i.status !== "Rejected")
    .filter((i) => daysBetween(DEMO_TODAY, i.dueDate) <= 7).length;

  const overdueAr = arInvoices
    .filter((i) => i.status !== "Paid" && i.daysOverdue > 0)
    .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
  const overdueArCount = arInvoices.filter(
    (i) => i.status !== "Paid" && i.daysOverdue > 0
  ).length;

  const totalLines = reconMatches.length || 1;
  const matchedLines = reconMatches.filter(
    (m) => m.status === "auto-matched" || m.status === "accepted"
  ).length;
  const matchRate = Math.round((matchedLines / totalLines) * 100);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Cash Position"
        value={cashPosition}
        format="currency"
        delta="+11.4% MoM"
        deltaTone="success"
        subtitle="Operating + reserve"
        accent="indigo"
        sparkline={[62, 68, 65, 74, 79, 86]}
        icon={<Wallet className="h-5 w-5" />}
      />
      <StatCard
        label="Payables Due (7d)"
        value={payablesDueWeek}
        format="currency"
        delta={`${payablesDueCount} open bills`}
        deltaTone={payablesDueCount > 3 ? "warning" : "neutral"}
        subtitle="Scheduled & pending"
        accent="warning"
        sparkline={[52, 48, 61, 44, 57, 42]}
        icon={<CalendarClock className="h-5 w-5" />}
      />
      <StatCard
        label="Overdue Receivables"
        value={overdueAr}
        format="currency"
        delta={`${overdueArCount} accounts`}
        deltaTone={overdueArCount > 0 ? "danger" : "success"}
        subtitle="Reminders ready"
        accent="danger"
        sparkline={[78, 72, 68, 64, 59, 54]}
        icon={<AlertCircle className="h-5 w-5" />}
      />
      <StatCard
        label="Auto-Match Rate"
        value={matchRate}
        format="percent"
        delta={`${matchedLines}/${totalLines} lines`}
        deltaTone={matchRate >= 80 ? "success" : "warning"}
        subtitle="HDFC current A/c"
        accent="cyan"
        sparkline={[54, 60, 62, 67, 72, matchRate]}
        icon={<GitCompareArrows className="h-5 w-5" />}
      />
    </div>
  );
}
