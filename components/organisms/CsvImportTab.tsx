"use client";

import React, { useMemo, useState } from "react";
import { Download, Upload, CheckCircle2, AlertTriangle } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  findDuplicateApInvoice,
  getTodayIso,
  parseImportCsv,
  SAMPLE_IMPORT_CSV,
} from "@/lib/finance";
import { downloadFile, formatINR } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";

export function CsvImportTab() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const addApInvoice = useFinanceStore((s) => s.addApInvoice);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [rawCsv, setRawCsv] = useState(SAMPLE_IMPORT_CSV);
  const parsed = useMemo(() => parseImportCsv(rawCsv), [rawCsv]);
  const previewRows = useMemo(() => {
    const today = getTodayIso();
    const seenBatch: { vendor: string; invoiceNo: string; taxableAmount: number; issueDate: string }[] = [];
    return parsed.map((row) => {
      if (!row.valid) return { ...row, duplicateReason: undefined as string | undefined };
      const dupLedger = findDuplicateApInvoice(apInvoices, {
        vendor: row.vendor,
        invoiceNo: row.invoiceNo,
        taxableAmount: row.taxableAmount,
        issueDate: today,
      });
      const dupBatch = seenBatch.find(
        (b) =>
          b.vendor.toLowerCase() === row.vendor.trim().toLowerCase() &&
          (b.invoiceNo.toLowerCase() === row.invoiceNo.trim().toLowerCase() ||
            (Math.round(b.taxableAmount) === Math.round(row.taxableAmount) &&
              b.issueDate === today))
      );
      seenBatch.push({
        vendor: row.vendor.trim(),
        invoiceNo: row.invoiceNo.trim(),
        taxableAmount: row.taxableAmount,
        issueDate: today,
      });
      return {
        ...row,
        duplicateReason: dupLedger?.reason ?? (dupBatch ? "Duplicate row within CSV batch" : undefined),
      };
    });
  }, [parsed, apInvoices]);
  const validRows = previewRows.filter((r) => r.valid);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setRawCsv(reader.result);
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    if (validRows.length === 0) return;
    let imported = 0;
    let blocked = 0;
    for (const row of validRows) {
      const saved = addApInvoice({
        vendor: row.vendor,
        vendorEmail: "",
        gstin: row.gstin,
        invoiceNo: row.invoiceNo,
        category: row.category,
        taxableAmount: row.taxableAmount,
        gstRate: row.gstRate,
        issueDate: getTodayIso(),
        dueDate: row.dueDate,
        poNumber: row.poNumber,
        grnNumber: row.grnNumber || undefined,
        poMatched: Boolean(row.poNumber && row.grnNumber),
        source: "manual",
        confidence: null,
        lineDescription: row.description,
      });
      if (saved) imported += 1;
      else blocked += 1;
    }
    pushToast({
      title:
        blocked > 0
          ? `Imported ${imported}, blocked ${blocked} duplicate${blocked === 1 ? "" : "s"}`
          : `Imported ${imported} vendor bill${imported === 1 ? "" : "s"}`,
      description:
        blocked > 0
          ? "Blocked duplicates were logged as Risk Watch flags."
          : "Rows without PO remain strictly 'No PO / Unmatched'",
      tone: blocked > 0 ? "warning" : "success",
    });
  };

  return (
    <div className="space-y-4 rounded-card border border-hairline bg-surface p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Tally / Excel CSV Import Simulation
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Upload a CSV or edit the sample rows below, inspect the column mapping preview, and import directly into Payables (zero fabricated fields).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() =>
              downloadFile(
                "sentient-sample-bills.csv",
                SAMPLE_IMPORT_CSV,
                "text/csv;charset=utf-8"
              )
            }
          >
            Sample CSV
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] border border-hairline-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-canvas">
            <Upload className="h-3.5 w-3.5" />
            Upload CSV
            <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
          </label>
        </div>
      </div>

      <textarea
        value={rawCsv}
        onChange={(e) => setRawCsv(e.target.value)}
        rows={5}
        aria-label="CSV content"
        className="w-full rounded-[12px] border border-hairline-strong bg-canvas p-3 font-mono text-[11.5px] leading-relaxed text-ink-secondary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
      />

      <div className="overflow-x-auto rounded-[12px] border border-hairline">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-[10.5px] font-semibold uppercase tracking-wider text-muted">
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Vendor / Invoice</th>
              <th className="px-4 py-2.5">GSTIN</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5 text-right">Taxable</th>
              <th className="px-4 py-2.5">PO / GRN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline/70">
            {previewRows.map((row, i) => (
              <tr key={`${row.invoiceNo}-${i}`}>
                <td className="px-4 py-2.5">
                  {!row.valid ? (
                    <Badge tone="danger">
                      <AlertTriangle className="h-3 w-3" /> Error
                    </Badge>
                  ) : row.duplicateReason ? (
                    <span title={row.duplicateReason}>
                      <Badge tone="danger">
                        <AlertTriangle className="h-3 w-3" /> Duplicate
                      </Badge>
                    </span>
                  ) : (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3 w-3" /> Ready
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <p className="font-semibold text-ink">{row.vendor || "—"}</p>
                  <p className="text-muted tabular-nums">{row.invoiceNo || "Missing #"}</p>
                </td>
                <td className="px-4 py-2.5 tabular-nums text-muted">
                  {row.gstin || "Blank"}
                </td>
                <td className="px-4 py-2.5 text-ink-secondary">{row.category}</td>
                <td className="px-4 py-2.5 text-right tabular-nums font-medium text-ink">
                  {formatINR(row.taxableAmount)} (+{row.gstRate}%)
                </td>
                <td className="px-4 py-2.5 text-muted">
                  {row.poNumber ? `${row.poNumber}${row.grnNumber ? ` / ${row.grnNumber}` : " (No GRN)"}` : "No PO / Unmatched"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end">
        <Button size="sm" disabled={validRows.length === 0} onClick={handleImport}>
          Import {validRows.length} bill{validRows.length === 1 ? "" : "s"} to Payables
        </Button>
      </div>
    </div>
  );
}
