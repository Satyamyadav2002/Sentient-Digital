"use client";

import React, { useState } from "react";
import {
  Check,
  X,
  Calendar,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Clock,
  Printer,
  Link2,
} from "lucide-react";
import { ApInvoice } from "@/lib/types";
import { apStatusTone } from "@/lib/ui";
import {
  getPoMatchMeta,
  resolveThreeWayFromStore,
  slugifyParty,
} from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import Link from "next/link";
import { formatINR, formatRelativeTime, formatShortDate } from "@/lib/format";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Amount } from "@/components/atoms/Amount";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/atoms/Modal";
import { Toggle } from "@/components/atoms/Toggle";
import { DetailLayout } from "@/components/templates/DetailLayout";
import { cn } from "@/lib/cn";

export function InvoicePreview({ invoice }: { invoice: ApInvoice }) {
  const approveApInvoice = useFinanceStore((s) => s.approveApInvoice);
  const rejectApInvoice = useFinanceStore((s) => s.rejectApInvoice);
  const scheduleApInvoice = useFinanceStore((s) => s.scheduleApInvoice);
  const markApPaid = useFinanceStore((s) => s.markApPaid);
  const attachPoGrn = useFinanceStore((s) => s.attachPoGrn);
  const purchaseOrders = useFinanceStore((s) => s.purchaseOrders);
  const grns = useFinanceStore((s) => s.grns);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const { po: linkedPo, grn: linkedGrn } = resolveThreeWayFromStore(
    invoice,
    purchaseOrders,
    grns
  );

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(
    invoice.scheduledDate || "2026-12-30"
  );
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [poInput, setPoInput] = useState(invoice.poNumber);
  const [grnInput, setGrnInput] = useState(invoice.grnNumber || "");
  const [linkMatched, setLinkMatched] = useState(invoice.poMatched);

  const canApprove =
    invoice.status === "Pending Approval" ||
    invoice.status === "Captured" ||
    invoice.status === "Overdue";
  const canPay = invoice.status === "Approved" || invoice.status === "Scheduled";

  const poMeta = getPoMatchMeta(invoice);
  const isAiCaptured = invoice.confidence !== null && invoice.fieldConfidence !== null;

  const extractedFields: { label: string; value: string; conf: number | null }[] = [
    {
      label: "Vendor Name",
      value: invoice.vendor,
      conf: invoice.fieldConfidence ? invoice.fieldConfidence.vendor : null,
    },
    {
      label: "GSTIN",
      value: invoice.gstin || "Not provided",
      conf: invoice.fieldConfidence ? invoice.fieldConfidence.gstin : null,
    },
    {
      label: "Invoice Number",
      value: invoice.invoiceNo,
      conf: invoice.fieldConfidence ? invoice.fieldConfidence.invoiceNo : null,
    },
    {
      label: "Taxable Amount",
      value: formatINR(invoice.taxableAmount),
      conf: invoice.fieldConfidence ? invoice.fieldConfidence.taxableAmount : null,
    },
    {
      label: "Due Date",
      value: invoice.dueDate ? formatShortDate(invoice.dueDate) : "Not provided",
      conf: invoice.fieldConfidence ? invoice.fieldConfidence.dueDate : null,
    },
    {
      label: "PO Reference",
      value: invoice.poNumber || "None",
      conf:
        invoice.fieldConfidence && invoice.poNumber
          ? invoice.fieldConfidence.poNumber
          : null,
    },
    {
      label: "GRN Reference",
      value: invoice.grnNumber || "None",
      conf: null,
    },
  ];

  const header = (
    <div className="flex flex-col gap-4 rounded-card border border-hairline bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={apStatusTone(invoice.status)} dot>
            {invoice.status}
          </Badge>
          <Badge tone={poMeta.tone}>{poMeta.detailLabel}</Badge>
          {isAiCaptured ? (
            <Badge tone="accent">AI Confidence {invoice.confidence}%</Badge>
          ) : (
            <Badge tone="neutral">Manual entry</Badge>
          )}
        </div>
        <h1 className="text-2xl font-semibold text-ink">
          <Link
            href={`/vendors/${slugifyParty(invoice.vendor)}`}
            className="hover:text-accent transition-colors"
          >
            {invoice.vendor}
          </Link>
        </h1>
        <p className="text-sm text-muted tabular-nums">
          {invoice.invoiceNo} · Issued {formatShortDate(invoice.issueDate)} · Due{" "}
          {invoice.dueDate ? formatShortDate(invoice.dueDate) : "—"} · Approval:{" "}
          {invoice.approvalLevel}
        </p>
      </div>

      <div className="no-print flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Printer className="h-4 w-4" />}
          onClick={() => window.print()}
        >
          Print / PDF
        </Button>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Link2 className="h-4 w-4" />}
          onClick={() => {
            setPoInput(invoice.poNumber);
            setGrnInput(invoice.grnNumber || "");
            setLinkMatched(invoice.poMatched);
            setLinkOpen(true);
          }}
        >
          {invoice.poNumber ? "Edit PO / GRN" : "Attach PO / GRN"}
        </Button>
        {canApprove && (
          <>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<X className="h-4 w-4" />}
              onClick={() => setRejectOpen(true)}
            >
              Reject
            </Button>
            <Button
              variant="success"
              size="sm"
              leftIcon={<Check className="h-4 w-4" />}
              onClick={() => approveApInvoice(invoice.id)}
            >
              Approve
            </Button>
          </>
        )}
        {canPay && (
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Calendar className="h-4 w-4" />}
              onClick={() => setScheduleOpen(true)}
            >
              Schedule
            </Button>
            <Button
              size="sm"
              leftIcon={<CreditCard className="h-4 w-4" />}
              onClick={() => markApPaid(invoice.id)}
            >
              Mark paid
            </Button>
          </>
        )}
      </div>
    </div>
  );

  const primary = (
    <>
      {/* Mock Document Preview */}
      <section className="rounded-card border border-hairline bg-surface p-6 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <FileText className="h-4 w-4 text-accent" />
            Document preview (Tax Invoice)
          </h2>
          <span className="text-xs text-muted">Original PDF simulation</span>
        </div>

        <div className="rounded-[16px] border border-hairline bg-canvas p-6 shadow-inner">
          <div className="mx-auto max-w-xl rounded-[12px] border border-hairline bg-surface p-6 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                  Tax Invoice
                </p>
                <p className="mt-1 text-lg font-semibold text-ink">{invoice.vendor}</p>
                <p className="text-xs text-muted tabular-nums">
                  GSTIN: {invoice.gstin || "Not provided"}
                </p>
                {invoice.vendorEmail && (
                  <p className="text-xs text-muted">{invoice.vendorEmail}</p>
                )}
              </div>
              <div className="text-right text-xs tabular-nums">
                <p className="font-semibold text-ink">{invoice.invoiceNo}</p>
                <p className="text-muted">Date: {formatShortDate(invoice.issueDate)}</p>
                <p className="text-muted">
                  Due: {invoice.dueDate ? formatShortDate(invoice.dueDate) : "—"}
                </p>
                <p className="text-muted">PO: {invoice.poNumber || "None"}</p>
                {invoice.grnNumber && (
                  <p className="text-muted">GRN: {invoice.grnNumber}</p>
                )}
              </div>
            </div>

            <div className="text-xs text-muted">
              Billed to: <span className="font-semibold text-ink">{companyName}</span>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-hairline text-left text-muted">
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 text-right font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Rate</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems.length === 0 ? (
                  <tr className="border-b border-hairline/60">
                    <td className="py-2.5 italic text-muted">
                      No line item description provided
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-muted">—</td>
                    <td className="py-2.5 text-right tabular-nums text-muted">—</td>
                    <td className="py-2.5 text-right tabular-nums font-medium text-ink">
                      {formatINR(invoice.taxableAmount)}
                    </td>
                  </tr>
                ) : (
                  invoice.lineItems.map((li) => (
                    <tr key={li.id} className="border-b border-hairline/60">
                      <td className="py-2.5 text-ink">{li.description}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted">{li.invQty}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted">
                        {formatINR(li.invRate)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-medium text-ink">
                        {formatINR(li.invQty * li.invRate)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="ml-auto max-w-[240px] space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-muted">
                <span>Taxable Subtotal</span>
                <span>{formatINR(invoice.taxableAmount)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>CGST ({invoice.gstRate / 2}%)</span>
                <span>{formatINR(invoice.cgst)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>SGST ({invoice.gstRate / 2}%)</span>
                <span>{formatINR(invoice.sgst)}</span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2 text-sm font-semibold text-ink">
                <span>Total Due</span>
                <span>{formatINR(invoice.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Way Match Panel */}
      <section className="rounded-card border border-hairline bg-surface p-6 shadow-card">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              3-Way Match (PO vs GRN vs Invoice)
            </h2>
            <p className="text-xs text-muted">
              {poMeta.canThreeWayMatch
                ? `References ${invoice.poNumber} · ${invoice.grnNumber} · Quantity & unit rate check`
                : invoice.poNumber
                ? `PO ${invoice.poNumber} recorded · Awaiting GRN before 3-way matching`
                : "No Purchase Order (PO) or GRN attached to this invoice"}
            </p>
          </div>
          <Badge tone={poMeta.tone} dot>
            {poMeta.label}
          </Badge>
        </div>

        {!poMeta.canThreeWayMatch ? (
          <div className="rounded-[14px] border border-dashed border-hairline-strong bg-canvas/80 p-5 text-xs leading-relaxed text-muted">
            {!invoice.poNumber ? (
              <p>
                <strong className="text-ink">No PO / Unmatched:</strong> 3-way matching only runs when both a Purchase Order (PO) and Goods Receipt Note (GRN) exist. No PO, GRN, or variance figures have been generated for this manual invoice.
              </p>
            ) : (
              <p>
                <strong className="text-ink">Pending GRN:</strong> Purchase Order{" "}
                <span className="font-medium text-ink tabular-nums">{invoice.poNumber}</span>{" "}
                is linked, but no GRN is recorded yet. 3-way match comparison requires both PO and GRN records.
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            {linkedPo && linkedGrn && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-accent-border/70 bg-accent-soft/45 px-3 py-2 text-[11px] text-ink-secondary">
                <span>
                  Backed by store records: <strong className="text-ink">{linkedPo.poNumber}</strong> ({linkedPo.status}) ·{" "}
                  <strong className="text-ink">{linkedGrn.grnNumber}</strong> (received by {linkedGrn.receivedBy})
                </span>
                <Link href="/purchase-orders" className="font-semibold text-accent hover:underline">
                  View PO / GRN →
                </Link>
              </div>
            )}
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-muted uppercase tracking-wider text-[10px]">
                  <th className="py-2 pr-3">Line Item</th>
                  <th className="py-2 px-2 text-right">PO Qty</th>
                  <th className="py-2 px-2 text-right">GRN Qty</th>
                  <th className="py-2 px-2 text-right">Inv Qty</th>
                  <th className="py-2 px-2 text-right">PO Rate</th>
                  <th className="py-2 px-2 text-right">Inv Rate</th>
                  <th className="py-2 pl-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems.map((li) => (
                  <tr
                    key={li.id}
                    className={cn(
                      "border-b border-hairline/70",
                      li.status === "mismatch" && "bg-warning-soft/45"
                    )}
                  >
                    <td className="py-3 pr-3">
                      <p className="font-medium text-ink">{li.description}</p>
                      {li.note && (
                        <p className="mt-0.5 text-[11px] text-warning-dark">{li.note}</p>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">
                      {li.poQty ?? "—"}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">
                      {li.grnQty ?? "—"}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums font-medium">
                      {li.invQty}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">
                      {li.poRate !== null ? formatINR(li.poRate) : "—"}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-2 text-right tabular-nums font-medium",
                        li.poRate !== null && li.invRate !== li.poRate && "text-danger-dark"
                      )}
                    >
                      {formatINR(li.invRate)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <Badge
                        tone={
                          li.status === "matched"
                            ? "success"
                            : li.status === "mismatch"
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {li.status === "matched"
                          ? "Match"
                          : li.status === "mismatch"
                          ? "Mismatch"
                          : "Unverified"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );

  const secondary = (
    <>
      {/* Extracted fields with confidence */}
      <section className="rounded-card border border-hairline bg-surface p-5 shadow-card space-y-3">
        <h2 className="text-base font-semibold text-ink">
          {isAiCaptured ? "Extracted fields & confidence" : "Entered invoice fields"}
        </h2>
        <div className="space-y-2.5">
          {extractedFields.map((f) => (
            <div
              key={f.label}
              className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-canvas/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-[11px] text-muted">{f.label}</p>
                <p className="truncate text-sm font-medium text-ink tabular-nums">
                  {f.value}
                </p>
              </div>
              {f.conf !== null && (
                <Badge
                  tone={f.conf >= 92 ? "success" : f.conf >= 82 ? "accent" : "warning"}
                >
                  {f.conf}%
                </Badge>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Validation checks */}
      <section className="rounded-card border border-hairline bg-surface p-5 shadow-card space-y-3">
        <h2 className="text-base font-semibold text-ink">Compliance checks</h2>
        <div className="space-y-2">
          {invoice.validationChecks.map((chk) => (
            <div
              key={chk.id}
              className="flex items-start gap-2.5 rounded-[12px] border border-hairline p-3"
            >
              {chk.passed ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              )}
              <div>
                <p className="text-xs font-semibold text-ink">{chk.label}</p>
                <p className="text-xs text-muted">{chk.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Payment history */}
      <section className="rounded-card border border-hairline bg-surface p-5 shadow-card space-y-3">
        <h2 className="text-base font-semibold text-ink">Payment history</h2>
        {invoice.payments.length === 0 ? (
          <p className="text-xs text-muted">
            {invoice.scheduledDate
              ? `Payment scheduled for ${formatShortDate(invoice.scheduledDate)}.`
              : "No payments executed yet."}
          </p>
        ) : (
          <div className="space-y-2">
            {invoice.payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-[12px] border border-success-border bg-success-soft/35 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-ink">{p.method} · {p.reference}</p>
                  <p className="text-muted">{formatShortDate(p.date)}</p>
                </div>
                <Amount value={p.amount} className="font-semibold text-success-dark" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approval Timeline & Audit Trail */}
      <section className="rounded-card border border-hairline bg-surface p-5 shadow-card space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Clock className="h-4 w-4 text-accent" />
          Audit trail & timeline
        </h2>
        <ol className="space-y-3 border-l-2 border-hairline pl-4">
          {invoice.timeline.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className={cn(
                  "absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-pill border-2 border-surface",
                  ev.tone === "success" && "bg-success",
                  ev.tone === "warning" && "bg-warning",
                  ev.tone === "danger" && "bg-danger",
                  (!ev.tone || ev.tone === "accent" || ev.tone === "neutral") && "bg-accent"
                )}
              />
              <p className="text-xs font-semibold text-ink">{ev.action}</p>
              {ev.detail && <p className="text-xs text-muted">{ev.detail}</p>}
              <p className="mt-0.5 text-[11px] text-subtle">
                {ev.actor} · {formatRelativeTime(ev.timestamp)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );

  return (
    <>
      <DetailLayout
        backHref="/payables"
        backLabel="Back to Payables"
        header={header}
        primary={primary}
        secondary={secondary}
      />

      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule payment"
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setScheduleOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                scheduleApInvoice(invoice.id, scheduleDate);
                setScheduleOpen(false);
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <Input
          label="Payout date"
          type="date"
          value={scheduleDate}
          onChange={(e) => setScheduleDate(e.target.value)}
        />
      </Modal>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject invoice"
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                rejectApInvoice(invoice.id, rejectReason.trim() || undefined);
                setRejectOpen(false);
              }}
            >
              Reject
            </Button>
          </>
        }
      >
        <Input
          label="Reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Specify mismatch or dispute…"
        />
      </Modal>

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title={invoice.poNumber ? "Edit PO / GRN reference" : "Attach PO / GRN reference"}
        description="3-way matching runs only when both a real PO and GRN reference are provided. Leave blank to keep Unmatched."
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                attachPoGrn(invoice.id, poInput, grnInput, linkMatched);
                setLinkOpen(false);
              }}
            >
              Save reference
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Input
            label="PO Number (optional)"
            value={poInput}
            onChange={(e) => {
              const val = e.target.value;
              setPoInput(val);
              if (!val.trim() || !grnInput.trim()) setLinkMatched(false);
            }}
            placeholder="Leave blank if no PO"
          />
          <Input
            label="GRN Number (optional)"
            value={grnInput}
            onChange={(e) => {
              const val = e.target.value;
              setGrnInput(val);
              if (!poInput.trim() || !val.trim()) setLinkMatched(false);
            }}
            placeholder="Required for 3-way match"
          />
          {poInput.trim() && grnInput.trim() && (
            <Toggle
              checked={linkMatched}
              onChange={setLinkMatched}
              label="Quantities & rates match PO/GRN"
              description="Turn off to flag this invoice as a 3-way match variance."
            />
          )}
        </div>
      </Modal>
    </>
  );
}
