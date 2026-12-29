"use client";

import React, { useState } from "react";
import { QrCode, Truck, CalendarClock } from "lucide-react";
import { ArInvoice } from "@/lib/types";
import { useFinanceStore } from "@/lib/store";
import { daysBetween, getTodayIso } from "@/lib/finance";
import { formatINR, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/atoms/Modal";

function MockIrnQr({ seed }: { seed: string }) {
  // Deterministic 9x9 QR-style finder pattern SVG (pure UI simulation)
  const cells: boolean[] = [];
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const corner =
      (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
    if (corner) {
      cells.push(true);
    } else {
      const ch = seed.charCodeAt(i % seed.length);
      cells.push((ch + r * 7 + c * 13) % 2 === 0);
    }
  }
  return (
    <svg
      width="92"
      height="92"
      viewBox="0 0 90 90"
      aria-label="Simulated e-Invoice QR code"
      className="shrink-0 rounded-lg border border-hairline bg-white p-1.5"
    >
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={(i % 9) * 10}
            y={Math.floor(i / 9) * 10}
            width="8.5"
            height="8.5"
            rx="1.5"
            fill="currentColor"
            className="text-ink"
          />
        ) : null
      )}
    </svg>
  );
}

export function EInvoiceModal({
  invoice,
  onClose,
}: {
  invoice: ArInvoice | null;
  onClose: () => void;
}) {
  const generateEInvoice = useFinanceStore((s) => s.generateEInvoice);
  const generateEwayBill = useFinanceStore((s) => s.generateEwayBill);
  const setPromiseToPay = useFinanceStore((s) => s.setPromiseToPay);

  const [transporter, setTransporter] = useState("BlueDart Express");
  const [vehicleNo, setVehicleNo] = useState("KA01AB4521");
  const [distanceKm, setDistanceKm] = useState("340");
  const [ptpDate, setPtpDate] = useState("2027-01-05");
  const [ptpNote, setPtpNote] = useState("");

  if (!invoice) return null;

  const eligibleEway = invoice.totalAmount > 50000;
  const ewayDaysLeft = invoice.ewayBill
    ? Math.max(0, daysBetween(getTodayIso(), invoice.ewayBill.validUntil))
    : null;

  return (
    <Modal
      open={Boolean(invoice)}
      onClose={onClose}
      title={`Compliance & Collections — ${invoice.invoiceNo}`}
      description={`${invoice.customer} · ${formatINR(invoice.totalAmount)} (simulated IRP / EWB)`}
      maxWidth="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-5 text-xs">
        {/* E-Invoice IRN / QR */}
        <section className="rounded-[14px] border border-hairline bg-canvas/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <QrCode className="h-4 w-4 text-accent" />
              E-Invoice (IRN &amp; QR)
            </h3>
            {invoice.eInvoiceIrn ? (
              <Badge tone="success" dot>
                Generated
              </Badge>
            ) : (
              <Button size="sm" onClick={() => generateEInvoice(invoice.id)}>
                Generate e-invoice
              </Button>
            )}
          </div>

          {invoice.eInvoiceIrn ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <MockIrnQr seed={invoice.eInvoiceIrn} />
              <div className="min-w-0 space-y-1">
                <p className="text-muted">Ack No: <strong className="text-ink tabular-nums">{invoice.eInvoiceAckNo}</strong></p>
                <p className="text-muted">Ack Date: <strong className="text-ink tabular-nums">{formatShortDate(invoice.eInvoiceDate || getTodayIso())}</strong></p>
                <p className="break-all font-mono text-[10.5px] text-ink-secondary">
                  IRN: {invoice.eInvoiceIrn}
                </p>
                <p className="text-[10.5px] text-subtle">
                  Simulated IRP payload for demo — not submitted to NIC portal.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-muted">
              Click Generate e-invoice to create a deterministic mock 64-character IRN hash and signed QR preview.
            </p>
          )}
        </section>

        {/* E-Way Bill (>₹50,000) */}
        <section className="rounded-[14px] border border-hairline bg-canvas/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Truck className="h-4 w-4 text-amber" />
              E-Way Bill (&gt;₹50,000)
            </h3>
            {invoice.ewayBill ? (
              <Badge tone="amber" dot>
                Valid {ewayDaysLeft}d left
              </Badge>
            ) : !eligibleEway ? (
              <Badge tone="neutral">Not required (≤₹50k)</Badge>
            ) : null}
          </div>

          {invoice.ewayBill ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11.5px]">
              <div>
                <p className="text-muted">EWB No</p>
                <p className="font-semibold text-ink tabular-nums">{invoice.ewayBill.number}</p>
              </div>
              <div>
                <p className="text-muted">Transporter</p>
                <p className="font-semibold text-ink">{invoice.ewayBill.transporter}</p>
              </div>
              <div>
                <p className="text-muted">Vehicle</p>
                <p className="font-semibold text-ink tabular-nums">{invoice.ewayBill.vehicleNo}</p>
              </div>
              <div>
                <p className="text-muted">Valid Until</p>
                <p className="font-semibold text-ink tabular-nums">
                  {formatShortDate(invoice.ewayBill.validUntil)}
                </p>
              </div>
            </div>
          ) : eligibleEway ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 items-end">
              <Input
                label="Transporter"
                value={transporter}
                onChange={(e) => setTransporter(e.target.value)}
              />
              <Input
                label="Vehicle No"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              />
              <Input
                label="Distance (km)"
                type="number"
                min={1}
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  generateEwayBill(
                    invoice.id,
                    transporter,
                    vehicleNo,
                    Number(distanceKm) || 100
                  )
                }
              >
                Draft EWB
              </Button>
            </div>
          ) : null}
        </section>

        {/* Promise-to-Pay Capture */}
        {invoice.status !== "Paid" && (
          <section className="rounded-[14px] border border-hairline bg-canvas/70 p-4 space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <CalendarClock className="h-4 w-4 text-teal" />
              Promise-to-Pay (Collections Agent)
            </h3>
            {invoice.promiseToPayDate && (
              <p className="rounded-lg border border-accent-border bg-accent-soft/60 px-3 py-2 text-ink">
                Logged commitment: <strong>{formatShortDate(invoice.promiseToPayDate)}</strong>
                {invoice.promiseToPayNote ? ` — ${invoice.promiseToPayNote}` : ""}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 items-end">
              <Input
                label="Promised date"
                type="date"
                value={ptpDate}
                onChange={(e) => setPtpDate(e.target.value)}
              />
              <Input
                label="Note (optional)"
                value={ptpNote}
                onChange={(e) => setPtpNote(e.target.value)}
                placeholder="e.g. CFO confirmed NEFT"
              />
              <Button
                size="sm"
                onClick={() => {
                  setPromiseToPay(invoice.id, ptpDate, ptpNote);
                  setPtpNote("");
                }}
              >
                Save promise
              </Button>
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
