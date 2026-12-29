"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Download,
  Send,
  IndianRupee,
  Mail,
  MessageSquare,
  QrCode,
  Pause,
  Play,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  buildArCsv,
  calculateGst,
  computeArAging,
  computeCustomerScore,
  generateReminderDraft,
  getArOverdueDays,
  slugifyParty,
} from "@/lib/finance";
import { ArInvoice } from "@/lib/types";
import { arStatusTone } from "@/lib/ui";
import { downloadFile, formatINR, formatRelativeTime, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/atoms/Modal";
import { SearchBar } from "@/components/molecules/SearchBar";
import { FilterBar } from "@/components/molecules/FilterBar";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EInvoiceModal } from "@/components/organisms/EInvoiceModal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { cn } from "@/lib/cn";

export function ReceivablesTable() {
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const settings = useFinanceStore((s) => s.settings);
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const addArInvoice = useFinanceStore((s) => s.addArInvoice);
  const issueDraftArInvoice = useFinanceStore((s) => s.issueDraftArInvoice);
  const sendArReminder = useFinanceStore((s) => s.sendArReminder);
  const recordArPayment = useFinanceStore((s) => s.recordArPayment);
  const pausedCustomers = useFinanceStore((s) => s.pausedCollectionCustomers);
  const togglePauseCollections = useFinanceStore((s) => s.togglePauseCollections);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [localSearch, setLocalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modals (store IDs so live updates immediately reflect inside open panels)
  const [reminderTargetId, setReminderTargetId] = useState<string | null>(null);
  const [reminderChannel, setReminderChannel] = useState<"Email" | "WhatsApp">("Email");
  const [reminderStage, setReminderStage] = useState<"day1" | "day7" | "day15">("day1");
  const [paymentTargetId, setPaymentTargetId] = useState<string | null>(null);
  const [complianceTargetId, setComplianceTargetId] = useState<string | null>(null);

  const reminderTarget = reminderTargetId
    ? arInvoices.find((i) => i.id === reminderTargetId) ?? null
    : null;
  const paymentTarget = paymentTargetId
    ? arInvoices.find((i) => i.id === paymentTargetId) ?? null
    : null;
  const complianceTarget = complianceTargetId
    ? arInvoices.find((i) => i.id === complianceTargetId) ?? null
    : null;
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"NEFT" | "RTGS" | "IMPS" | "UPI">("NEFT");
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    customer: "",
    customerEmail: "",
    customerPhone: "+91 98200 12345",
    gstin: "27AABCC1122K1Z4",
    description: "Finance automation SaaS retainer",
    taxableAmount: "120000",
    gstRate: "18",
    dueDate: "2027-01-25",
  });

  const aging = useMemo(() => computeArAging(arInvoices), [arInvoices]);
  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return arInvoices
      .filter((i) => (statusFilter === "All" ? true : i.status === statusFilter))
      .filter((i) =>
        query
          ? i.customer.toLowerCase().includes(query) ||
            i.invoiceNo.toLowerCase().includes(query) ||
            i.description.toLowerCase().includes(query)
          : true
      );
  }, [arInvoices, statusFilter, query]);

  const draft = reminderTarget
    ? generateReminderDraft(
        reminderTarget,
        reminderChannel,
        settings.reminderTone,
        settings.companyName,
        reminderStage
      )
    : null;

  const liveTaxable = Number(form.taxableAmount) || 0;
  const liveGstRate = Number(form.gstRate) || 18;
  const liveGst = calculateGst(liveTaxable, liveGstRate);

  const handleExport = () => {
    downloadFile(
      "sentient-receivables.csv",
      buildArCsv(filtered),
      "text/csv;charset=utf-8"
    );
    pushToast({
      title: "CSV exported",
      description: `${filtered.length} customer invoices downloaded`,
      tone: "info",
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customer.trim() || liveTaxable <= 0) {
      pushToast({
        title: "Incomplete invoice",
        description: "Enter customer name and taxable amount.",
        tone: "warning",
      });
      return;
    }
    addArInvoice({
      customer: form.customer.trim(),
      customerEmail: form.customerEmail || "accounts@client-demo.in",
      customerPhone: form.customerPhone || "+91 98200 12345",
      gstin: form.gstin || "27AABCC1122K1Z4",
      description: form.description || "Professional services",
      taxableAmount: liveTaxable,
      gstRate: liveGstRate,
      dueDate: form.dueDate,
    });
    setCreateOpen(false);
    setForm({ ...form, customer: "", customerEmail: "" });
  };

  const bucketColors = [
    "border-success-border bg-gradient-to-br from-success-soft/80 to-teal-soft/50",
    "border-amber-border bg-gradient-to-br from-amber-soft/80 to-canvas",
    "border-warning-border bg-gradient-to-br from-warning-soft/85 to-clay-soft/30",
    "border-clay-border bg-gradient-to-br from-clay-soft/85 to-danger-soft/50",
  ];

  return (
    <div className="space-y-5">
      {/* Aging buckets */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {aging.map((b, i) => (
          <SpotlightCard
            key={b.key}
            className={cn(
              "rounded-[18px] border p-4 shadow-xs transition-transform hover:-translate-y-0.5 hover:shadow-card",
              bucketColors[i]
            )}
          >
            <p className="text-xs font-medium text-ink-secondary">{b.label}</p>
            <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
              {formatINR(b.amount)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              {b.count} open {b.count === 1 ? "invoice" : "invoices"}
            </p>
          </SpotlightCard>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 card-bevel sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <SearchBar
            value={localSearch}
            onChange={setLocalSearch}
            placeholder="Search customer, invoice #, description…"
            className="w-full md:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create invoice
            </Button>
          </div>
        </div>
        <FilterBar
          value={statusFilter}
          onChange={setStatusFilter}
          options={["All", "Draft", "Overdue", "Partially Paid", "Sent", "Paid"].map(
            (s) => ({
              value: s,
              label: s,
              count:
                s === "All"
                  ? arInvoices.length
                  : arInvoices.filter((i) => i.status === s).length,
            })
          )}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-card border border-hairline bg-surface card-bevel">
        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No receivables match your filter"
              description="Clear the filter or create a new customer invoice."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-canvas/80 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Customer / Invoice</th>
                  <th className="px-4 py-3">Issued / Due</th>
                  <th className="px-4 py-3 text-right">Invoice Total</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-4 py-3 text-center">Overdue</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Reminder</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
                  const overdueDays = getArOverdueDays(inv);
                  const custInvoices = arInvoices.filter((x) => x.customer === inv.customer);
                  const score = computeCustomerScore(custInvoices);
                  const isPaused = pausedCustomers.includes(inv.customer);
                  return (
                    <tr
                      key={inv.id}
                      className="border-b border-hairline/80 transition-colors hover:bg-surface-hover"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/customers/${slugifyParty(inv.customer)}`}
                            className="font-medium text-ink hover:text-accent transition-colors"
                          >
                            {inv.customer}
                          </Link>
                          <Badge tone={score.tone} className="px-1.5 py-0 text-[10px] tabular-nums">
                            {score.score}/100
                          </Badge>
                          {isPaused && (
                            <Badge tone="neutral" className="px-1.5 py-0 text-[10px]">
                              Paused
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {inv.invoiceNo} · {inv.description}
                          {inv.status === "Draft" ? " · Excluded from AR/GST totals" : ""}
                          {inv.promiseToPayDate ? ` · PTP ${formatShortDate(inv.promiseToPayDate)}` : ""}
                        </p>
                        {(inv.eInvoiceIrn || inv.ewayBill) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] tabular-nums">
                            {inv.eInvoiceIrn && (
                              <span className="inline-flex items-center gap-1 rounded border border-success-border bg-success-soft/70 px-1.5 py-0.5 font-mono text-success-dark">
                                <QrCode className="h-3 w-3" />
                                IRN {inv.eInvoiceIrn.slice(0, 12)}…
                              </span>
                            )}
                            {inv.ewayBill && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-border bg-amber-soft/70 px-1.5 py-0.5 font-medium text-amber">
                                EWB {inv.ewayBill.number} · valid {formatShortDate(inv.ewayBill.validUntil)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                        <div>{formatShortDate(inv.issueDate)}</div>
                        <div className="text-muted">
                          Due {formatShortDate(inv.dueDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={inv.totalAmount} className="text-sm text-ink-secondary" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount
                          value={balance}
                          className="text-sm font-semibold text-ink"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs tabular-nums">
                        {overdueDays > 0 && inv.status !== "Paid" && inv.status !== "Draft" ? (
                          <Badge tone={overdueDays > 30 ? "danger" : "warning"}>
                            {overdueDays}d
                          </Badge>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={arStatusTone(inv.status)} dot>
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">
                        {inv.lastReminderSent ? (
                          <span>
                            {inv.lastReminderChannel} ·{" "}
                            {formatRelativeTime(inv.lastReminderSent)}
                          </span>
                        ) : (
                          <span className="text-subtle">Not sent</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            title="E-Invoice IRN, E-Way Bill & Promise-to-Pay"
                            onClick={() => setComplianceTargetId(inv.id)}
                            leftIcon={<QrCode className="h-3 w-3" />}
                          >
                            IRN
                          </Button>
                          {inv.status === "Draft" ? (
                            <Button
                              size="sm"
                              onClick={() => issueDraftArInvoice(inv.id)}
                            >
                              Issue invoice
                            </Button>
                          ) : inv.status !== "Paid" ? (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                title={isPaused ? "Resume auto-reminders" : "Pause auto-reminders"}
                                onClick={() => togglePauseCollections(inv.customer)}
                              >
                                {isPaused ? (
                                  <Play className="h-3 w-3 text-success-dark" />
                                ) : (
                                  <Pause className="h-3 w-3 text-muted" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setReminderTargetId(inv.id);
                                  setReminderChannel("Email");
                                  setReminderStage(
                                    overdueDays > 14
                                      ? "day15"
                                      : overdueDays > 6
                                      ? "day7"
                                      : "day1"
                                  );
                                }}
                                leftIcon={<Send className="h-3 w-3" />}
                              >
                                Remind
                              </Button>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => {
                                  setPaymentTargetId(inv.id);
                                  setPaymentAmount(String(balance));
                                }}
                                leftIcon={<IndianRupee className="h-3 w-3" />}
                              >
                                Collect
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs font-medium text-success-dark pl-1">
                              Settled
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Send Reminder Modal */}
      <Modal
        open={Boolean(reminderTarget)}
        onClose={() => setReminderTargetId(null)}
        title="Send payment reminder"
        description={
          reminderTarget
            ? `Drafted message (${reminderStage === "day1" ? "Day 1 · Polite" : reminderStage === "day7" ? "Day 7 · Firm" : "Day 15 · Final Escalation"}) for ${reminderTarget.customer}.`
            : undefined
        }
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReminderTargetId(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (reminderTarget) {
                  sendArReminder(reminderTarget.id, reminderChannel);
                  setReminderTargetId(null);
                }
              }}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              Send via {reminderChannel}
            </Button>
          </>
        }
      >
        {reminderTarget && draft && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={reminderChannel === "Email" ? "primary" : "secondary"}
                leftIcon={<Mail className="h-3.5 w-3.5" />}
                onClick={() => setReminderChannel("Email")}
              >
                Email
              </Button>
              <Button
                size="sm"
                variant={reminderChannel === "WhatsApp" ? "primary" : "secondary"}
                leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                onClick={() => setReminderChannel("WhatsApp")}
              >
                WhatsApp
              </Button>
            </div>
            <div className="rounded-[14px] border border-hairline bg-canvas p-4 space-y-2">
              <p className="text-xs text-muted">
                To:{" "}
                <span className="font-medium text-ink">
                  {reminderChannel === "Email"
                    ? reminderTarget.customerEmail
                    : reminderTarget.customerPhone}
                </span>
              </p>
              {draft.subject && (
                <p className="text-xs text-muted">
                  Subject:{" "}
                  <span className="font-semibold text-ink">{draft.subject}</span>
                </p>
              )}
              <pre className="whitespace-pre-wrap pt-2 font-sans text-sm leading-relaxed text-ink-secondary">
                {draft.body}
              </pre>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-[12px] border border-hairline bg-surface p-1.5 text-[11px]" role="tablist" aria-label="Reminder cadence stage">
              <button
                type="button"
                role="tab"
                aria-selected={reminderStage === "day1"}
                onClick={() => setReminderStage("day1")}
                className={cn(
                  "rounded-lg p-2 text-center font-medium transition-colors",
                  reminderStage === "day1"
                    ? "bg-accent-soft text-accent font-semibold"
                    : "text-muted hover:bg-canvas"
                )}
              >
                Day 1 · Polite
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reminderStage === "day7"}
                onClick={() => setReminderStage("day7")}
                className={cn(
                  "rounded-lg p-2 text-center font-medium transition-colors",
                  reminderStage === "day7"
                    ? "bg-amber-soft text-amber font-semibold"
                    : "text-muted hover:bg-canvas"
                )}
              >
                Day 7 · Firm
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reminderStage === "day15"}
                onClick={() => setReminderStage("day15")}
                className={cn(
                  "rounded-lg p-2 text-center font-medium transition-colors",
                  reminderStage === "day15"
                    ? "bg-danger-soft text-danger-dark font-semibold"
                    : "text-muted hover:bg-canvas"
                )}
              >
                Day 15 · Escalate
              </button>
            </div>
            <p className="text-[11px] text-subtle">
              Simulated send: updates last-reminder timestamp and activity feed immediately.
            </p>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(paymentTarget)}
        onClose={() => setPaymentTargetId(null)}
        title="Record customer payment"
        description={
          paymentTarget
            ? `Balance due on ${paymentTarget.invoiceNo}: ${formatINR(
                Math.max(0, paymentTarget.totalAmount - paymentTarget.paidAmount)
              )}`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaymentTargetId(null)}>
              Cancel
            </Button>
            <Button
              variant="success"
              onClick={() => {
                if (paymentTarget) {
                  recordArPayment(
                    paymentTarget.id,
                    Number(paymentAmount) || 0,
                    paymentMethod
                  );
                  setPaymentTargetId(null);
                }
              }}
            >
              Record payment
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Amount received (₹)"
            type="number"
            min={1}
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
          />
          <Select
            label="Payment mode"
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as "NEFT" | "RTGS" | "IMPS" | "UPI")
            }
            options={[
              { value: "NEFT", label: "NEFT" },
              { value: "RTGS", label: "RTGS" },
              { value: "IMPS", label: "IMPS" },
              { value: "UPI", label: "UPI" },
            ]}
          />
        </div>
      </Modal>

      {/* Create Customer Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create customer invoice"
        description="Auto-assigns sequential invoice number (SD/26-27/xxx) and computes GST."
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-ar-form">
              Issue invoice
            </Button>
          </>
        }
      >
        <form id="create-ar-form" onSubmit={handleCreate} className="space-y-3.5">
          <Input
            label="Customer name"
            required
            value={form.customer}
            onChange={(e) => setForm({ ...form, customer: e.target.value })}
            placeholder="e.g. Meridian Labs Pvt. Ltd."
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              value={form.customerEmail}
              onChange={(e) =>
                setForm({ ...form, customerEmail: e.target.value })
              }
              placeholder="accounts@meridian.in"
            />
            <Input
              label="GSTIN"
              value={form.gstin}
              onChange={(e) =>
                setForm({ ...form, gstin: e.target.value.toUpperCase() })
              }
            />
          </div>
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Taxable amount (₹)"
              type="number"
              min={1}
              required
              value={form.taxableAmount}
              onChange={(e) =>
                setForm({ ...form, taxableAmount: e.target.value })
              }
            />
            <Select
              label="GST rate"
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
              options={[
                { value: "5", label: "5%" },
                { value: "12", label: "12%" },
                { value: "18", label: "18%" },
                { value: "28", label: "28%" },
              ]}
            />
            <Input
              label="Due date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
          <div className="rounded-[14px] border border-hairline bg-canvas p-3.5 text-xs space-y-1">
            <div className="flex justify-between text-muted">
              <span>CGST ({liveGstRate / 2}%) + SGST ({liveGstRate / 2}%)</span>
              <span className="tabular-nums">
                {formatINR(liveGst.cgst + liveGst.sgst)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-ink pt-1 border-t border-hairline">
              <span>Total Receivable</span>
              <span className="tabular-nums">{formatINR(liveGst.totalAmount)}</span>
            </div>
          </div>
        </form>
      </Modal>

      <EInvoiceModal
        invoice={complianceTarget}
        onClose={() => setComplianceTargetId(null)}
      />
    </div>
  );
}
