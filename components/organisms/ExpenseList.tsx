"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Check,
  X,
  Paperclip,
  AlertTriangle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { EXPENSE_CATEGORIES, EXPENSE_POLICY_LIMITS, getTodayIso } from "@/lib/finance";
import { ExpenseCategory, ExpenseClaim } from "@/lib/types";
import { expenseStatusTone } from "@/lib/ui";
import { formatINR, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Avatar } from "@/components/atoms/Avatar";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Toggle } from "@/components/atoms/Toggle";
import { Modal } from "@/components/atoms/Modal";
import { FilterBar } from "@/components/molecules/FilterBar";
import { EmptyState } from "@/components/molecules/EmptyState";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

export function ExpenseList() {
  const expenses = useFinanceStore((s) => s.expenses);
  const addExpenseClaim = useFinanceStore((s) => s.addExpenseClaim);
  const approveExpense = useFinanceStore((s) => s.approveExpense);
  const rejectExpense = useFinanceStore((s) => s.rejectExpense);
  const reimburseExpense = useFinanceStore((s) => s.reimburseExpense);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [filter, setFilter] = useState("All");
  const [newOpen, setNewOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<{
    claim: ExpenseClaim;
    mode: "approve" | "reject";
  } | null>(null);
  const [comment, setComment] = useState("");

  const [form, setForm] = useState({
    employee: "",
    role: "Senior Engineer",
    department: "Engineering",
    category: "Travel" as ExpenseCategory,
    description: "",
    amount: "8500",
    receiptAttached: true,
    date: getTodayIso(),
  });

  const filtered = useMemo(
    () =>
      expenses.filter((e) => (filter === "All" ? true : e.status === filter)),
    [expenses, filter]
  );

  const totalPending = expenses
    .filter((e) => e.status === "Pending Approval")
    .reduce((s, e) => s + e.amount, 0);
  const policyFlagCount = expenses.filter(
    (e) => e.status === "Pending Approval" && !e.withinPolicy
  ).length;

  const currentLimit = EXPENSE_POLICY_LIMITS[form.category];
  const numericAmount = Number(form.amount) || 0;
  const exceedsLimit = numericAmount > currentLimit;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employee.trim() || !form.description.trim() || numericAmount <= 0) {
      pushToast({
        title: "Incomplete expense claim",
        description: "Employee name, description, and amount are required.",
        tone: "warning",
      });
      return;
    }
    addExpenseClaim({
      employee: form.employee.trim(),
      role: form.role.trim() || "Team Member",
      department: form.department,
      category: form.category,
      description: form.description.trim(),
      amount: numericAmount,
      receiptAttached: form.receiptAttached,
      date: form.date,
    });
    setNewOpen(false);
    setForm({ ...form, employee: "", description: "", amount: "4500" });
  };

  return (
    <div className="space-y-5">
      {/* Mini summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SpotlightCard className="rounded-[18px] border border-accent-border/80 bg-gradient-to-br from-accent-soft/80 to-forest-soft/45 p-4 card-bevel transition-transform hover:-translate-y-0.5">
          <p className="text-xs font-semibold text-accent">Pending Approval Value</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {formatINR(totalPending)}
          </p>
        </SpotlightCard>
        <SpotlightCard className="rounded-[18px] border border-warning-border bg-gradient-to-br from-warning-soft/85 to-clay-soft/35 p-4 card-bevel transition-transform hover:-translate-y-0.5">
          <p className="text-xs font-semibold text-warning-dark">Policy Flags</p>
          <p className="mt-1 text-xl font-bold text-ink tabular-nums">
            {policyFlagCount} claims
          </p>
        </SpotlightCard>
        <SpotlightCard className="rounded-[18px] border border-amber-border/85 bg-gradient-to-br from-amber-soft/80 to-surface p-4 card-bevel transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-amber">Reimbursement Flow</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                Submit → Approve → Pay
              </p>
            </div>
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setNewOpen(true)}
            >
              New claim
            </Button>
          </div>
        </SpotlightCard>
      </div>

      <FilterBar
        value={filter}
        onChange={setFilter}
        options={[
          "All",
          "Pending Approval",
          "Approved",
          "Reimbursed",
          "Rejected",
        ].map((s) => ({
          value: s,
          label: s,
          count:
            s === "All"
              ? expenses.length
              : expenses.filter((e) => e.status === s).length,
        }))}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No expense claims in this view"
          description="Submit a new employee expense claim or switch status filters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((claim) => (
            <div
              key={claim.id}
              className="flex flex-col justify-between rounded-card border border-hairline bg-surface p-5 card-bevel transition-all hover:-translate-y-0.5 hover:border-hairline-strong hover:shadow-lift"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={claim.employee} tone="accent" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {claim.employee}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {claim.role} · {claim.department} · {formatShortDate(claim.date)}
                      </p>
                    </div>
                  </div>
                  <Badge tone={expenseStatusTone(claim.status)} dot>
                    {claim.status}
                  </Badge>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-accent">
                      {claim.category}
                    </span>
                    <Amount
                      value={claim.amount}
                      className="text-lg font-semibold text-ink"
                    />
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">
                    {claim.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {claim.withinPolicy ? (
                    <Badge tone="success">
                      <ShieldCheck className="h-3 w-3" />
                      Within limit ({formatINR(claim.policyLimit)})
                    </Badge>
                  ) : (
                    <Badge tone="warning">
                      <AlertTriangle className="h-3 w-3" />
                      {claim.amount > claim.policyLimit
                        ? `Exceeds ₹${claim.policyLimit.toLocaleString("en-IN")} cap`
                        : "Missing receipt"}
                    </Badge>
                  )}
                  <Badge tone={claim.receiptAttached ? "neutral" : "danger"}>
                    <Paperclip className="h-3 w-3" />
                    {claim.receiptAttached ? "Receipt attached" : "No receipt"}
                  </Badge>
                  <Badge tone="neutral">{claim.approvalLevel}</Badge>
                </div>

                {claim.comment && (
                  <p className="rounded-[10px] border border-hairline bg-canvas px-3 py-2 text-xs text-muted">
                    Reviewer note: {claim.comment}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-hairline pt-3.5">
                {claim.status === "Pending Approval" && (
                  <>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<X className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setActionTarget({ claim, mode: "reject" });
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
                        setActionTarget({ claim, mode: "approve" });
                        setComment("");
                      }}
                    >
                      Approve
                    </Button>
                  </>
                )}
                {claim.status === "Approved" && (
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<Wallet className="h-3.5 w-3.5" />}
                    onClick={() => reimburseExpense(claim.id)}
                  >
                    Mark reimbursed
                  </Button>
                )}
                {claim.status === "Reimbursed" && (
                  <span className="text-xs font-medium text-success-dark">
                    Settled to employee bank
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Claim Modal */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New expense claim"
        description="Category policy caps are checked automatically in real time."
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="new-exp-form">
              Submit claim
            </Button>
          </>
        }
      >
        <form id="new-exp-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Employee name"
              required
              value={form.employee}
              onChange={(e) => setForm({ ...form, employee: e.target.value })}
              placeholder="e.g. Karthik Rao"
            />
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={["Engineering", "Sales", "Product", "Operations", "People", "Finance", "Growth"].map(
                (d) => ({ value: d, label: d })
              )}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as ExpenseCategory })
              }
              options={EXPENSE_CATEGORIES.map((c) => ({
                value: c,
                label: `${c} (cap ₹${EXPENSE_POLICY_LIMITS[c].toLocaleString("en-IN")})`,
              }))}
            />
            <Input
              label="Amount (₹)"
              type="number"
              min={1}
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>

          {exceedsLimit && (
            <div className="flex items-start gap-2.5 rounded-[12px] border border-warning-border bg-warning-soft px-3.5 py-2.5 text-xs text-warning-dark">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                This claim exceeds the <strong>{form.category}</strong> policy limit of{" "}
                <strong>{formatINR(currentLimit)}</strong> by{" "}
                <strong>{formatINR(numericAmount - currentLimit)}</strong>. It will be flagged for manual review.
              </span>
            </div>
          )}

          <Input
            label="Description"
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Purpose of spend, client/project name…"
          />

          <Toggle
            checked={form.receiptAttached}
            onChange={(v) => setForm({ ...form, receiptAttached: v })}
            label="Receipt attached"
            description="Claims without GST invoice/receipt trigger a compliance flag."
          />
        </form>
      </Modal>

      {/* Approve / Reject with comment */}
      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={
          actionTarget?.mode === "approve"
            ? "Approve expense claim"
            : "Reject expense claim"
        }
        description={
          actionTarget
            ? `${actionTarget.claim.employee} · ${actionTarget.claim.category} · ${formatINR(
                actionTarget.claim.amount
              )}`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={actionTarget?.mode === "approve" ? "success" : "danger"}
              onClick={() => {
                if (!actionTarget) return;
                if (actionTarget.mode === "approve") {
                  approveExpense(actionTarget.claim.id, comment.trim() || undefined);
                } else {
                  rejectExpense(actionTarget.claim.id, comment.trim() || undefined);
                }
                setActionTarget(null);
              }}
            >
              {actionTarget?.mode === "approve" ? "Confirm approval" : "Confirm rejection"}
            </Button>
          </>
        }
      >
        <Input
          label="Reviewer comment (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add context for audit trail…"
        />
      </Modal>
    </div>
  );
}
