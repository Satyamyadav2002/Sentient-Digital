"use client";

import React, { useMemo, useState } from "react";
import { Layers, Download, CheckCircle2 } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { buildPaymentRunCsv, daysBetween, DEMO_TODAY } from "@/lib/finance";
import { downloadFile, formatINR, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Modal } from "@/components/atoms/Modal";
import { Amount } from "@/components/atoms/Amount";

const DEFAULT_TDS_BY_CATEGORY: Record<string, number> = {
  Rent: 10,
  "Professional Services": 10,
  Logistics: 2,
  Software: 2,
  "Raw Material": 0,
  Utilities: 0,
};

export function PaymentRunPanel() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const createPaymentRun = useFinanceStore((s) => s.createPaymentRun);
  const markPaymentRunPaid = useFinanceStore((s) => s.markPaymentRunPaid);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [dueWindow, setDueWindow] = useState(30);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [tdsRates, setTdsRates] = useState<Record<string, number>>({});

  const eligible = useMemo(
    () =>
      apInvoices.filter((i) => {
        if (i.status !== "Approved" && i.status !== "Scheduled") return false;
        if (!i.dueDate) return true;
        return daysBetween(DEMO_TODAY, i.dueDate) <= dueWindow;
      }),
    [apInvoices, dueWindow]
  );

  const openCreator = () => {
    const initialIds = eligible.map((e) => e.id);
    const initialTds: Record<string, number> = {};
    for (const e of eligible) {
      initialTds[e.id] = DEFAULT_TDS_BY_CATEGORY[e.category] ?? 0;
    }
    setSelectedIds(initialIds);
    setTdsRates(initialTds);
    setOpen(true);
  };

  const totals = useMemo(() => {
    const chosen = eligible.filter((i) => selectedIds.includes(i.id));
    const gross = chosen.reduce((s, i) => s + i.totalAmount, 0);
    const tds = chosen.reduce((s, i) => {
      const r = tdsRates[i.id] ?? 0;
      return s + (r > 0 ? Math.round((i.taxableAmount * r) / 100) : 0);
    }, 0);
    return { count: chosen.length, gross, tds, net: Math.max(0, gross - tds) };
  }, [eligible, selectedIds, tdsRates]);

  const handleCreate = () => {
    const run = createPaymentRun(selectedIds, tdsRates);
    if (run) {
      setOpen(false);
    }
  };

  return (
    <section className="rounded-card border border-hairline bg-surface p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <Layers className="h-4 w-4 text-accent" />
            Payment Runs (Bulk Payout)
          </h2>
          <p className="text-xs text-muted">
            Batch Approved/Scheduled vendor bills, apply TDS (0%/1%/2%/10%), download NEFT/RTGS file CSV, and mark paid in one action.
          </p>
        </div>
        <Button size="sm" onClick={openCreator} leftIcon={<Layers className="h-3.5 w-3.5" />}>
          Create payment run
        </Button>
      </div>

      {paymentRuns.length > 0 && (
        <div className="overflow-x-auto rounded-[14px] border border-hairline">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-4 py-2.5">Run #</th>
                <th className="px-4 py-2.5">Value Date</th>
                <th className="px-4 py-2.5">Bills</th>
                <th className="px-4 py-2.5 text-right">Gross</th>
                <th className="px-4 py-2.5 text-right">TDS</th>
                <th className="px-4 py-2.5 text-right">Net Payout</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70">
              {paymentRuns.map((run) => (
                <tr key={run.id}>
                  <td className="px-4 py-3 font-semibold text-ink tabular-nums">{run.runNo}</td>
                  <td className="px-4 py-3 text-muted tabular-nums">{formatShortDate(run.date)}</td>
                  <td className="px-4 py-3 text-ink-secondary">{run.items.length} bills</td>
                  <td className="px-4 py-3 text-right">
                    <Amount value={run.grossTotal} className="text-ink-secondary" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Amount value={run.tdsTotal} className="text-amber font-medium" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Amount value={run.netTotal} className="font-semibold text-ink" />
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        run.status === "Paid"
                          ? "success"
                          : run.status === "Pending Approval"
                          ? "warning"
                          : "accent"
                      }
                      dot
                    >
                      {run.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Download className="h-3 w-3" />}
                        onClick={() => {
                          downloadFile(
                            `${run.runNo.toLowerCase()}-neft-rtgs.csv`,
                            buildPaymentRunCsv(run),
                            "text/csv;charset=utf-8"
                          );
                          pushToast({
                            title: "Payment file CSV downloaded",
                            description: `${run.runNo} (${run.items.length} beneficiaries)`,
                            tone: "info",
                          });
                        }}
                      >
                        CSV
                      </Button>
                      {run.status !== "Paid" && (
                        <Button
                          size="sm"
                          variant="success"
                          leftIcon={<CheckCircle2 className="h-3 w-3" />}
                          onClick={() => markPaymentRunPaid(run.id)}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create payment run"
        description="Select approved/scheduled vendor invoices, pick TDS rate per bill, and generate an NEFT/RTGS payout batch."
        maxWidth="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={totals.count === 0} onClick={handleCreate}>
              Queue run ({formatINR(totals.net)} net)
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">Due within next</span>
            <select
              value={dueWindow}
              onChange={(e) => setDueWindow(Number(e.target.value))}
              className="rounded-control border border-hairline-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink"
            >
              <option value={7}>7 days</option>
              <option value={15}>15 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
            </select>
          </div>

          {eligible.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-hairline bg-canvas p-6 text-center text-xs text-muted">
              No Approved or Scheduled bills fall in this due window. Approve vendor invoices first in Payables or Approvals.
            </p>
          ) : (
            <div className="divide-y divide-hairline overflow-hidden rounded-[12px] border border-hairline">
              {eligible.map((inv) => {
                const checked = selectedIds.includes(inv.id);
                const rate = tdsRates[inv.id] ?? 0;
                const tds = rate > 0 ? Math.round((inv.taxableAmount * rate) / 100) : 0;
                return (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-surface px-3.5 py-3 text-xs"
                  >
                    <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(inv.id)
                              ? prev.filter((x) => x !== inv.id)
                              : [...prev, inv.id]
                          )
                        }
                        className="h-4 w-4 rounded border-hairline-strong accent-emerald-700"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{inv.vendor}</p>
                        <p className="text-muted tabular-nums">
                          {inv.invoiceNo} · {inv.category} · Due {inv.dueDate ? formatShortDate(inv.dueDate) : "—"}
                        </p>
                      </div>
                    </label>
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`TDS rate for ${inv.invoiceNo}`}
                        value={rate}
                        onChange={(e) =>
                          setTdsRates({ ...tdsRates, [inv.id]: Number(e.target.value) })
                        }
                        className="rounded-lg border border-hairline-strong bg-canvas px-2 py-1 text-[11px] font-medium text-ink"
                      >
                        <option value={0}>TDS 0%</option>
                        <option value={1}>TDS 1%</option>
                        <option value={2}>TDS 2%</option>
                        <option value={10}>TDS 10%</option>
                      </select>
                      <div className="text-right tabular-nums">
                        <p className="font-semibold text-ink">
                          {formatINR(inv.totalAmount - tds)}
                        </p>
                        {tds > 0 && (
                          <p className="text-[10px] text-amber">TDS −{formatINR(tds)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 rounded-[12px] border border-hairline bg-canvas p-3 text-xs tabular-nums">
            <div>
              <p className="text-muted">Gross</p>
              <p className="font-semibold text-ink">{formatINR(totals.gross)}</p>
            </div>
            <div>
              <p className="text-muted">TDS Deduction</p>
              <p className="font-semibold text-amber">−{formatINR(totals.tds)}</p>
            </div>
            <div>
              <p className="text-muted">Net Payout</p>
              <p className="font-semibold text-accent">{formatINR(totals.net)}</p>
            </div>
          </div>
        </div>
      </Modal>
    </section>
  );
}
