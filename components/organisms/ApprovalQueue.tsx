"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { getPoMatchMeta } from "@/lib/finance";
import { formatINRCompact } from "@/lib/format";
import { ChartCard } from "@/components/molecules/ChartCard";
import { ApprovalCard } from "@/components/molecules/ApprovalCard";
import { EmptyState } from "@/components/molecules/EmptyState";

export function ApprovalQueue({ limit = 5 }: { limit?: number }) {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const settings = useFinanceStore((s) => s.settings);
  const approveApInvoice = useFinanceStore((s) => s.approveApInvoice);
  const rejectApInvoice = useFinanceStore((s) => s.rejectApInvoice);
  const approveExpense = useFinanceStore((s) => s.approveExpense);
  const rejectExpense = useFinanceStore((s) => s.rejectExpense);

  const queueItems = [
    ...apInvoices
      .filter((i) => i.status === "Pending Approval" || i.status === "Captured")
      .map((i) => {
        const poMeta = getPoMatchMeta(i);
        return {
          id: i.id,
          type: "AP" as const,
          title: i.vendor,
          subtitle: `${i.invoiceNo} · ${i.category} · ${poMeta.label}`,
          amount: i.totalAmount,
          level: i.approvalLevel,
          href: `/invoices/${i.id}`,
          policyWarning:
            poMeta.status === "matched"
              ? undefined
              : poMeta.status === "unmatched"
              ? "No PO / Unmatched"
              : poMeta.status === "pending-grn"
              ? "Pending GRN"
              : "PO variance",
          onApprove: () => approveApInvoice(i.id),
          onReject: () => rejectApInvoice(i.id, "Returned from dashboard queue"),
        };
      }),
    ...expenses
      .filter((e) => e.status === "Pending Approval")
      .map((e) => ({
        id: e.id,
        type: "Expense" as const,
        title: `${e.employee} — ${e.category}`,
        subtitle: e.description,
        amount: e.amount,
        level: e.approvalLevel,
        href: "/expenses",
        policyWarning: !e.receiptAttached
          ? "No receipt"
          : !e.withinPolicy
          ? `Over ₹${e.policyLimit.toLocaleString("en-IN")}`
          : undefined,
        onApprove: () => approveExpense(e.id),
        onReject: () => rejectExpense(e.id, "Policy exception flagged"),
      })),
  ].slice(0, limit);

  return (
    <ChartCard
      title="Approvals queue"
      subtitle={`Rules: ≤${formatINRCompact(settings.autoApproveThreshold)} auto · ≤${formatINRCompact(settings.managerThreshold)} manager · >${formatINRCompact(settings.managerThreshold)} finance head`}
      action={
        <Link
          href="/payables"
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {queueItems.length === 0 ? (
        <EmptyState
          title="All caught up!"
          description="No pending invoices or expense claims require approval right now."
          icon={<CheckCircle2 className="h-5 w-5 text-success" />}
        />
      ) : (
        <div className="space-y-2.5">
          {queueItems.map((item) => (
            <ApprovalCard key={`${item.type}-${item.id}`} {...item} />
          ))}
        </div>
      )}
    </ChartCard>
  );
}
