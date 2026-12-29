"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, X, CheckCheck, Clock, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/atoms/Modal";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { getPoMatchMeta, hoursWaiting } from "@/lib/finance";
import { ApprovalLevel } from "@/lib/types";
import { cn } from "@/lib/cn";

interface UnifiedItem {
  key: string;
  id: string;
  kind: "AP" | "Expense" | "Payment Run";
  title: string;
  subtitle: string;
  amount: number;
  level: ApprovalLevel;
  hours: number;
  href: string;
  warning?: string;
}

export default function ApprovalsPage() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const settings = useFinanceStore((s) => s.settings);

  const approveApInvoice = useFinanceStore((s) => s.approveApInvoice);
  const bulkApproveAp = useFinanceStore((s) => s.bulkApproveAp);
  const rejectApInvoice = useFinanceStore((s) => s.rejectApInvoice);
  const approveExpense = useFinanceStore((s) => s.approveExpense);
  const bulkApproveExpenses = useFinanceStore((s) => s.bulkApproveExpenses);
  const rejectExpense = useFinanceStore((s) => s.rejectExpense);
  const approvePaymentRun = useFinanceStore((s) => s.approvePaymentRun);
  const rejectPaymentRun = useFinanceStore((s) => s.rejectPaymentRun);

  const [selectedApIds, setSelectedApIds] = useState<string[]>([]);
  const [selectedExpIds, setSelectedExpIds] = useState<string[]>([]);
  const [actionItem, setActionItem] = useState<{
    item: UnifiedItem;
    mode: "approve" | "reject";
  } | null>(null);
  const [comment, setComment] = useState("");

  const items = useMemo<UnifiedItem[]>(() => {
    const ap: UnifiedItem[] = apInvoices
      .filter((i) => i.status === "Pending Approval" || i.status === "Captured")
      .map((i) => {
        const meta = getPoMatchMeta(i);
        return {
          key: `ap-${i.id}`,
          id: i.id,
          kind: "AP",
          title: i.vendor,
          subtitle: `${i.invoiceNo} · ${i.category} · ${meta.label}`,
          amount: i.totalAmount,
          level: i.approvalLevel,
          hours: hoursWaiting(i.submittedAt),
          href: `/invoices/${i.id}`,
          warning: meta.status === "matched" ? undefined : meta.label,
        };
      });

    const exp: UnifiedItem[] = expenses
      .filter((e) => e.status === "Pending Approval")
      .map((e) => ({
        key: `exp-${e.id}`,
        id: e.id,
        kind: "Expense",
        title: `${e.employee} — ${e.category}`,
        subtitle: e.description,
        amount: e.amount,
        level: e.approvalLevel,
        hours: hoursWaiting(e.submittedAt),
        href: "/expenses",
        warning: !e.withinPolicy
          ? !e.receiptAttached
            ? "Missing receipt"
            : "Over policy cap"
          : undefined,
      }));

    const runs: UnifiedItem[] = paymentRuns
      .filter((r) => r.status === "Pending Approval")
      .map((r) => ({
        key: `pr-${r.id}`,
        id: r.id,
        kind: "Payment Run",
        title: `Payment Run ${r.runNo}`,
        subtitle: `${r.items.length} vendor bills · TDS ₹${r.tdsTotal.toLocaleString("en-IN")}`,
        amount: r.netTotal,
        level: r.approvalLevel,
        hours: hoursWaiting(r.submittedAt),
        href: "/payables",
      }));

    return [...runs, ...ap, ...exp].sort((a, b) => b.hours - a.hours);
  }, [apInvoices, expenses, paymentRuns]);

  const confirmAction = () => {
    if (!actionItem) return;
    const { item, mode } = actionItem;
    const note = comment.trim() || undefined;
    if (item.kind === "AP") {
      if (mode === "approve") approveApInvoice(item.id, note);
      else rejectApInvoice(item.id, note);
    } else if (item.kind === "Expense") {
      if (mode === "approve") approveExpense(item.id, note);
      else rejectExpense(item.id, note);
    } else {
      if (mode === "approve") approvePaymentRun(item.id);
      else rejectPaymentRun(item.id);
    }
    setActionItem(null);
    setComment("");
  };

  const selectableApIds = useMemo(
    () => items.filter((i) => i.kind === "AP").map((i) => i.id),
    [items]
  );
  const selectableExpIds = useMemo(
    () => items.filter((i) => i.kind === "Expense").map((i) => i.id),
    [items]
  );
  const totalSelected = selectedApIds.length + selectedExpIds.length;
  const allSelectableCount = selectableApIds.length + selectableExpIds.length;
  const allSelected =
    allSelectableCount > 0 && totalSelected === allSelectableCount;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedApIds([]);
      setSelectedExpIds([]);
    } else {
      setSelectedApIds(selectableApIds);
      setSelectedExpIds(selectableExpIds);
    }
  };

  const handleBulkApprove = () => {
    if (selectedApIds.length > 0) bulkApproveAp(selectedApIds);
    if (selectedExpIds.length > 0) bulkApproveExpenses(selectedExpIds);
    setSelectedApIds([]);
    setSelectedExpIds([]);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Unified Maker-Checker Queue"
        title="Approvals"
        italicAccent="inbox."
        description={`Rules: ≤₹${settings.autoApproveThreshold.toLocaleString("en-IN")} Auto · ≤₹${settings.managerThreshold.toLocaleString("en-IN")} Manager · above goes to Finance Head.`}
        actions={
          totalSelected > 0 ? (
            <Button
              variant="success"
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" />}
              onClick={handleBulkApprove}
            >
              Bulk approve ({totalSelected})
              {selectedApIds.length > 0 && selectedExpIds.length > 0
                ? ` · ${selectedApIds.length} AP, ${selectedExpIds.length} Exp`
                : selectedExpIds.length > 0
                ? " Expenses"
                : " AP"}
            </Button>
          ) : undefined
        }
      />

      {settings.delegateApprovals && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-amber-border bg-amber-soft/75 px-5 py-3.5 text-sm text-amber">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              <strong>Out-of-office delegation active:</strong> Approvals are delegated to{" "}
              <strong>{settings.delegateTo}</strong>.
            </span>
          </div>
          <Link href="/settings" className="text-xs font-semibold underline">
            Change in Settings
          </Link>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Approvals inbox is clear"
          description="No pending AP invoices, expense claims, or payment runs require action."
        />
      ) : (
        <div className="space-y-3">
          {allSelectableCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-hairline bg-canvas px-4 py-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink-secondary">
                <input
                  type="checkbox"
                  aria-label="Select all AP invoices and expenses"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-hairline-strong accent-emerald-700"
                />
                <span>
                  Select all AP &amp; expenses ({selectableApIds.length} AP ·{" "}
                  {selectableExpIds.length} Exp)
                </span>
              </label>
              {totalSelected > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedApIds([]);
                    setSelectedExpIds([]);
                  }}
                  className="font-semibold text-muted hover:text-ink"
                >
                  Clear selection
                </button>
              )}
            </div>
          )}
          {items.map((item) => {
            const slaRed = item.hours > 48;
            return (
              <div
                key={item.key}
                className="flex flex-col gap-3 rounded-[16px] border border-hairline bg-surface p-4 transition-colors hover:border-hairline-strong sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {(item.kind === "AP" || item.kind === "Expense") && (
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.title}`}
                      checked={
                        item.kind === "AP"
                          ? selectedApIds.includes(item.id)
                          : selectedExpIds.includes(item.id)
                      }
                      onChange={() => {
                        if (item.kind === "AP") {
                          setSelectedApIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((x) => x !== item.id)
                              : [...prev, item.id]
                          );
                        } else {
                          setSelectedExpIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((x) => x !== item.id)
                              : [...prev, item.id]
                          );
                        }
                      }}
                      className="mt-1 h-4 w-4 rounded border-hairline-strong accent-emerald-700"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          item.kind === "AP"
                            ? "accent"
                            : item.kind === "Payment Run"
                            ? "forest"
                            : "amber"
                        }
                      >
                        {item.kind}
                      </Badge>
                      <Badge
                        tone={
                          item.level === "Finance Head"
                            ? "danger"
                            : item.level === "Manager"
                            ? "warning"
                            : "success"
                        }
                      >
                        {item.level}
                      </Badge>
                      {item.warning && <Badge tone="warning">{item.warning}</Badge>}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                          slaRed
                            ? "border-danger-border bg-danger-soft text-danger-dark"
                            : "border-hairline bg-canvas text-muted"
                        )}
                      >
                        <Clock className="h-3 w-3" />
                        {item.hours}h waiting
                      </span>
                    </div>
                    <Link
                      href={item.href}
                      className="block truncate text-sm font-semibold text-ink hover:text-accent"
                    >
                      {item.title}
                    </Link>
                    <p className="truncate text-xs text-muted">{item.subtitle}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <Amount value={item.amount} className="text-sm font-semibold text-ink" />
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<X className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setActionItem({ item, mode: "reject" });
                        setComment("");
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="success"
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setActionItem({ item, mode: "approve" });
                        setComment("");
                      }}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(actionItem)}
        onClose={() => setActionItem(null)}
        title={
          actionItem?.mode === "approve"
            ? `Approve ${actionItem.item.kind}`
            : `Reject ${actionItem?.item.kind ?? ""}`
        }
        description={
          actionItem
            ? `${actionItem.item.title} · ₹${actionItem.item.amount.toLocaleString("en-IN")}`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActionItem(null)}>
              Cancel
            </Button>
            <Button
              variant={actionItem?.mode === "approve" ? "success" : "danger"}
              onClick={confirmAction}
            >
              Confirm
            </Button>
          </>
        }
      >
        <Input
          label="Reviewer comment (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Logged into the voucher audit trail…"
        />
      </Modal>
    </AppShell>
  );
}
