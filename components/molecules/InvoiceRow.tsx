"use client";

import React from "react";
import Link from "next/link";
import { Check, Eye, Calendar, CreditCard, X } from "lucide-react";
import { ApInvoice } from "@/lib/types";
import { apStatusTone } from "@/lib/ui";
import { getPoMatchMeta, slugifyParty } from "@/lib/finance";
import { formatShortDate } from "@/lib/format";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { IconButton } from "@/components/atoms/IconButton";

export interface InvoiceRowProps {
  invoice: ApInvoice;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onApprove: (id: string) => void;
  onSchedule: (invoice: ApInvoice) => void;
  onMarkPaid: (id: string) => void;
  onReject: (invoice: ApInvoice) => void;
}

export function InvoiceRow({
  invoice,
  selected,
  onToggleSelect,
  onApprove,
  onSchedule,
  onMarkPaid,
  onReject,
}: InvoiceRowProps) {
  const canApprove =
    invoice.status === "Pending Approval" ||
    invoice.status === "Captured" ||
    invoice.status === "Overdue";
  const canScheduleOrPay =
    invoice.status === "Approved" || invoice.status === "Scheduled";
  const poMeta = getPoMatchMeta(invoice);

  return (
    <tr className="group border-b border-hairline/80 transition-colors hover:bg-surface-hover">
      <td className="w-10 px-4 py-3.5">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(invoice.id)}
          aria-label={`Select invoice ${invoice.invoiceNo}`}
          className="h-4 w-4 rounded border-hairline-strong text-accent focus:ring-accent"
        />
      </td>
      <td className="px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <Link
            href={`/invoices/${invoice.id}`}
            className="font-medium text-ink hover:text-accent transition-colors"
          >
            {invoice.vendor}
          </Link>
          <Link
            href={`/vendors/${slugifyParty(invoice.vendor)}`}
            className="text-[10.5px] font-medium text-accent/80 hover:text-accent hover:underline"
          >
            360°
          </Link>
        </div>
        <p className="text-xs text-muted mt-0.5 tabular-nums">
          {invoice.invoiceNo} · {invoice.gstin || "No GSTIN"}
        </p>
      </td>
      <td className="px-4 py-3.5 text-sm text-ink-secondary whitespace-nowrap">
        {invoice.category}
      </td>
      <td className="px-4 py-3.5 text-sm text-ink-secondary whitespace-nowrap tabular-nums">
        <div>{formatShortDate(invoice.dueDate)}</div>
        {invoice.scheduledDate && invoice.status === "Scheduled" && (
          <div className="text-[11px] text-accent">
            Pay {formatShortDate(invoice.scheduledDate)}
          </div>
        )}
      </td>
      <td className="px-4 py-3.5 text-right">
        <Amount value={invoice.totalAmount} className="font-semibold text-ink" />
        <p className="text-[11px] text-subtle tabular-nums">
          GST {invoice.gstRate}% · {invoice.approvalLevel}
        </p>
      </td>
      <td className="px-4 py-3.5 text-center">
        <Badge tone={poMeta.tone} dot>
          {poMeta.label}
        </Badge>
      </td>
      <td className="px-4 py-3.5">
        <Badge tone={apStatusTone(invoice.status)}>{invoice.status}</Badge>
      </td>
      <td className="px-4 py-3.5 text-right">
        <div className="inline-flex items-center justify-end gap-1">
          <Link href={`/invoices/${invoice.id}`} aria-label="View invoice">
            <IconButton label="View details" size="sm">
              <Eye className="h-4 w-4" />
            </IconButton>
          </Link>
          {canApprove && (
            <IconButton
              label="Approve invoice"
              size="sm"
              className="text-success-dark hover:bg-success-soft"
              onClick={() => onApprove(invoice.id)}
            >
              <Check className="h-4 w-4" />
            </IconButton>
          )}
          {canScheduleOrPay && (
            <>
              <IconButton
                label="Schedule payment"
                size="sm"
                className="text-accent hover:bg-accent-soft"
                onClick={() => onSchedule(invoice)}
              >
                <Calendar className="h-4 w-4" />
              </IconButton>
              <IconButton
                label="Mark as paid"
                size="sm"
                className="text-success-dark hover:bg-success-soft"
                onClick={() => onMarkPaid(invoice.id)}
              >
                <CreditCard className="h-4 w-4" />
              </IconButton>
            </>
          )}
          {invoice.status !== "Paid" && invoice.status !== "Rejected" && (
            <IconButton
              label="Reject invoice"
              size="sm"
              variant="danger"
              onClick={() => onReject(invoice)}
            >
              <X className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </td>
    </tr>
  );
}
