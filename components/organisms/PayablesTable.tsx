"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Download,
  CheckCheck,
  Sparkles,
  ArrowUpDown,
  ShieldCheck,
  AlertTriangle,
  FileCode2,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  AP_CATEGORIES,
  buildApCsv,
  buildTallyXml,
  calculateGst,
  findDuplicateApInvoice,
  getTodayIso,
  runInvoiceValidation,
  SIMULATED_VENDOR_TEMPLATES,
} from "@/lib/finance";
import { ApCategory, ApInvoice, ApStatus } from "@/lib/types";
import { downloadFile, formatINR } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/atoms/Modal";
import { Badge } from "@/components/atoms/Badge";
import { FilterBar } from "@/components/molecules/FilterBar";
import { SearchBar } from "@/components/molecules/SearchBar";
import { InvoiceRow } from "@/components/molecules/InvoiceRow";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Stepper } from "@/components/molecules/Stepper";
import { PaymentRunPanel } from "@/components/organisms/PaymentRunPanel";

const CAPTURE_STEPS = [
  { label: "Reading invoice document", detail: "OCR parsing tables, headers & tax blocks" },
  { label: "Extracting fields", detail: "Vendor, GSTIN, line items, taxable amount & due date" },
  { label: "Matching PO & GRN", detail: "3-way check against purchase order ledger" },
  { label: "GST & duplicate validation", detail: "Statutory regex, arithmetic & duplicate scan" },
];

type SortKey = "dueDate" | "amount" | "vendor";

export function PayablesTable() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const addApInvoice = useFinanceStore((s) => s.addApInvoice);
  const approveApInvoice = useFinanceStore((s) => s.approveApInvoice);
  const bulkApproveAp = useFinanceStore((s) => s.bulkApproveAp);
  const rejectApInvoice = useFinanceStore((s) => s.rejectApInvoice);
  const scheduleApInvoice = useFinanceStore((s) => s.scheduleApInvoice);
  const markApPaid = useFinanceStore((s) => s.markApPaid);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [localSearch, setLocalSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("dueDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<ApInvoice | null>(null);
  const [scheduleDate, setScheduleDate] = useState("2026-12-30");
  const [rejectTarget, setRejectTarget] = useState<ApInvoice | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Add invoice & simulated AI capture state
  const emptyManualForm = () => ({
    vendor: "",
    vendorEmail: "",
    gstin: "",
    invoiceNo: "",
    category: "Software" as ApCategory,
    taxableAmount: "",
    gstRate: "18",
    issueDate: getTodayIso(),
    dueDate: "",
    poNumber: "",
    grnNumber: "",
    poMatched: false,
    source: "manual" as "manual" | "ai-capture",
    confidence: null as number | null,
    lineDescription: "",
  });

  const [captureStage, setCaptureStage] = useState<number>(-1); // -1 idle, 0..3 running, 4 done
  const [capturing, setCapturing] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyManualForm);

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { All: apInvoices.length };
    for (const inv of apInvoices) {
      map[inv.status] = (map[inv.status] ?? 0) + 1;
    }
    return map;
  }, [apInvoices]);

  const filterOptions: { value: string; label: string; count: number }[] = [
    "All",
    "Pending Approval",
    "Captured",
    "Approved",
    "Scheduled",
    "Overdue",
    "Paid",
    "Rejected",
  ].map((s) => ({
    value: s,
    label: s,
    count: statusCounts[s as ApStatus | "All"] ?? 0,
  }));

  const filtered = useMemo(() => {
    return apInvoices
      .filter((i) => (statusFilter === "All" ? true : i.status === statusFilter))
      .filter((i) => {
        if (!combinedSearch) return true;
        return (
          i.vendor.toLowerCase().includes(combinedSearch) ||
          i.invoiceNo.toLowerCase().includes(combinedSearch) ||
          i.gstin.toLowerCase().includes(combinedSearch) ||
          i.category.toLowerCase().includes(combinedSearch)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === "amount") cmp = a.totalAmount - b.totalAmount;
        else if (sortBy === "vendor") cmp = a.vendor.localeCompare(b.vendor);
        else cmp = a.dueDate.localeCompare(b.dueDate);
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [apInvoices, statusFilter, combinedSearch, sortBy, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAllVisible = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((i) => i.id));
  };

  const handleBulkApprove = () => {
    bulkApproveAp(selectedIds);
    setSelectedIds([]);
  };

  const handleExport = () => {
    downloadFile("sentient-payables.csv", buildApCsv(filtered), "text/csv;charset=utf-8");
    pushToast({
      title: "CSV exported",
      description: `${filtered.length} vendor invoices downloaded`,
      tone: "info",
    });
  };

  const handleExportTally = () => {
    downloadFile(
      "sentient-tally-vouchers.xml",
      buildTallyXml(filtered, companyName),
      "application/xml;charset=utf-8"
    );
    const activeCount = filtered.filter((i) => i.status !== "Rejected").length;
    pushToast({
      title: "TallyPrime XML exported",
      description: `${activeCount} Purchase vouchers ready for Tally import`,
      tone: "success",
    });
  };

  const runSimulatedCapture = () => {
    setCapturing(true);
    setCaptureStage(0);
    const tpl =
      SIMULATED_VENDOR_TEMPLATES[
        Math.floor(Math.random() * SIMULATED_VENDOR_TEMPLATES.length)
      ];
    const variance = 0.92 + Math.random() * 0.22;
    const taxable = Math.round((tpl.baseAmount * variance) / 100) * 100;
    const invNum = `INV-${tpl.vendor.slice(0, 3).toUpperCase()}-${Math.floor(
      2700 + Math.random() * 700
    )}`;
    const conf = Math.floor(82 + Math.random() * 17);
    const poMatch = Math.random() > 0.2;
    const poSuffix = Math.floor(440 + Math.random() * 50);
    const grnSuffix = Math.floor(910 + Math.random() * 80);

    const timers = [450, 950, 1450, 1950];
    timers.forEach((delay, idx) => {
      window.setTimeout(() => {
        setCaptureStage(idx + 1);
        if (idx === timers.length - 1) {
          setForm({
            vendor: tpl.vendor,
            vendorEmail: tpl.vendorEmail,
            gstin: tpl.gstin,
            invoiceNo: invNum,
            category: tpl.category,
            taxableAmount: String(taxable),
            gstRate: String(tpl.gstRate),
            issueDate: getTodayIso(),
            dueDate: "2027-01-15",
            poNumber: `PO-26-${poSuffix}`,
            grnNumber: `GRN-${grnSuffix}`,
            poMatched: poMatch,
            source: "ai-capture",
            confidence: conf,
            lineDescription: tpl.lineItem,
          });
          setCapturing(false);
        }
      }, delay);
    });
  };

  const liveTaxable = Number(form.taxableAmount) || 0;
  const liveGstRate = Number(form.gstRate) || 18;
  const liveGst = calculateGst(liveTaxable, liveGstRate);
  const liveChecks = runInvoiceValidation({
    invoiceNo: form.invoiceNo || "DRAFT",
    gstin: form.gstin || "",
    taxableAmount: liveTaxable,
    cgst: liveGst.cgst,
    sgst: liveGst.sgst,
    igst: 0,
    totalAmount: liveGst.totalAmount,
    issueDate: form.issueDate,
    dueDate: form.dueDate,
    existingInvoiceNos: apInvoices.map((i) => i.invoiceNo),
  });

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    setDuplicateError(null);
    if (!form.vendor.trim() || !form.invoiceNo.trim() || liveTaxable <= 0) {
      pushToast({
        title: "Missing required fields",
        description: "Vendor name, invoice number, and amount are required.",
        tone: "warning",
      });
      return;
    }
    if (!form.dueDate.trim()) {
      pushToast({
        title: "Due date required",
        description: "Please select a due date before saving this vendor invoice.",
        tone: "warning",
      });
      return;
    }
    const dup = findDuplicateApInvoice(apInvoices, {
      vendor: form.vendor.trim(),
      invoiceNo: form.invoiceNo.trim(),
      taxableAmount: liveTaxable,
      issueDate: form.issueDate,
    });
    const hasPo = form.poNumber.trim().length > 0;
    const hasGrn = form.grnNumber.trim().length > 0;
    const saved = addApInvoice({
      vendor: form.vendor.trim(),
      vendorEmail: form.vendorEmail.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      invoiceNo: form.invoiceNo.trim(),
      category: form.category,
      taxableAmount: liveTaxable,
      gstRate: liveGstRate,
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      poNumber: form.poNumber.trim(),
      grnNumber: form.grnNumber.trim() || undefined,
      poMatched: hasPo && hasGrn ? form.poMatched : false,
      source: form.source,
      confidence: form.source === "ai-capture" ? form.confidence : null,
      lineDescription: form.lineDescription.trim(),
    });
    if (!saved) {
      setDuplicateError(
        dup
          ? `${dup.reason}. Submission blocked and flagged in Risk Watch.`
          : "Duplicate vendor invoice detected. Submission blocked and flagged in Risk Watch."
      );
      return;
    }
    setAddOpen(false);
    setCaptureStage(-1);
    setDuplicateError(null);
    setForm(emptyManualForm());
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-card border border-hairline editorial-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <SearchBar
            value={localSearch}
            onChange={setLocalSearch}
            placeholder="Filter by vendor, invoice #, GSTIN, category…"
            className="w-full md:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <Button
                variant="success"
                size="sm"
                leftIcon={<CheckCheck className="h-4 w-4" />}
                onClick={handleBulkApprove}
              >
                Bulk approve ({selectedIds.length})
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FileCode2 className="h-4 w-4" />}
              onClick={handleExportTally}
            >
              Tally XML
            </Button>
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
              onClick={() => {
                setForm(emptyManualForm());
                setCaptureStage(-1);
                setDuplicateError(null);
                setAddOpen(true);
              }}
            >
              Add vendor invoice
            </Button>
          </div>
        </div>
        <FilterBar
          options={filterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-card border border-hairline editorial-surface">
        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching vendor invoices"
              description="Try adjusting your search query or status filter, or capture a new invoice."
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    setStatusFilter("All");
                    setLocalSearch("");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-canvas/80 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible invoices"
                      checked={
                        filtered.length > 0 &&
                        selectedIds.length === filtered.length
                      }
                      onChange={toggleAllVisible}
                      className="h-4 w-4 rounded border-hairline-strong text-accent focus:ring-accent"
                    />
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("vendor")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Vendor / Invoice
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("dueDate")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Due Date
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("amount")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Total Amount
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-center">PO Match</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <InvoiceRow
                    key={inv.id}
                    invoice={inv}
                    selected={selectedIds.includes(inv.id)}
                    onToggleSelect={toggleSelect}
                    onApprove={(id) => approveApInvoice(id)}
                    onSchedule={(i) => {
                      setScheduleTarget(i);
                      setScheduleDate(i.scheduledDate || "2026-12-30");
                    }}
                    onMarkPaid={(id) => markApPaid(id)}
                    onReject={(i) => {
                      setRejectTarget(i);
                      setRejectReason("");
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Runs (Bulk Payout) */}
      <PaymentRunPanel />

      {/* Add Vendor Invoice + Simulated AI Capture Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add vendor invoice"
        description="Enter details manually (no fields are invented) or run simulated AI capture."
        maxWidth="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-ap-form" disabled={capturing}>
              Save to Payables
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Simulated AI capture card */}
          <div className="rounded-[16px] border border-accent-border bg-accent-soft/45 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Sparkles className="h-4 w-4 text-accent" />
                  Simulated AI Invoice Capture
                </p>
                <p className="text-xs text-muted">
                  Auto-fills fields from realistic Indian vendor templates with randomized variation.
                </p>
              </div>
              <Button
                size="sm"
                loading={capturing}
                onClick={runSimulatedCapture}
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              >
                {captureStage === 4 ? "Capture another" : "Run AI capture"}
              </Button>
            </div>
            {captureStage >= 0 && (
              <div className="mt-4 rounded-[12px] border border-hairline bg-surface p-3.5">
                <Stepper steps={CAPTURE_STEPS} activeIndex={captureStage} />
              </div>
            )}
          </div>

          <form id="add-ap-form" onSubmit={handleSubmitNew} className="space-y-4">
            {duplicateError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[12px] border border-danger-border bg-danger-soft/80 px-3.5 py-2.5 text-xs font-medium text-danger-dark"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{duplicateError}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Entry mode</span>
              {form.source === "ai-capture" && form.confidence !== null ? (
                <Badge tone="accent">
                  Simulated AI capture · {form.confidence}% confidence
                </Badge>
              ) : (
                <Badge tone="neutral">
                  Manual entry · No AI confidence fabricated
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Vendor name"
                required
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="e.g. CloudPeak Infra Pvt. Ltd."
              />
              <Input
                label="Invoice number"
                required
                value={form.invoiceNo}
                onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })}
                placeholder="INV-26-901"
              />
              <Input
                label="GSTIN (optional)"
                value={form.gstin}
                onChange={(e) =>
                  setForm({ ...form, gstin: e.target.value.toUpperCase() })
                }
                placeholder="Leave blank if unavailable"
              />
              <Input
                label="Vendor email (optional)"
                type="email"
                value={form.vendorEmail}
                onChange={(e) =>
                  setForm({ ...form, vendorEmail: e.target.value })
                }
                placeholder="Leave blank if unavailable"
              />
              <Select
                label="Category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as ApCategory })
                }
                options={AP_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
              <Input
                label="Taxable amount (₹)"
                type="number"
                min={1}
                required
                value={form.taxableAmount}
                onChange={(e) =>
                  setForm({ ...form, taxableAmount: e.target.value })
                }
                placeholder="Enter amount"
              />
              <Select
                label="GST slab"
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                options={[
                  { value: "0", label: "0% (Exempt)" },
                  { value: "5", label: "5% (2.5% CGST + 2.5% SGST)" },
                  { value: "12", label: "12% (6% CGST + 6% SGST)" },
                  { value: "18", label: "18% (9% CGST + 9% SGST)" },
                  { value: "28", label: "28% (14% CGST + 14% SGST)" },
                ]}
              />
              <Input
                label="Line description (optional)"
                value={form.lineDescription}
                onChange={(e) =>
                  setForm({ ...form, lineDescription: e.target.value })
                }
                placeholder="Leave blank if not specified"
              />
              <Input
                label="PO number (optional)"
                value={form.poNumber}
                onChange={(e) => {
                  const nextPo = e.target.value;
                  setForm({
                    ...form,
                    poNumber: nextPo,
                    poMatched: nextPo.trim() && form.grnNumber.trim() ? form.poMatched : false,
                  });
                }}
                placeholder="No PO → Unmatched"
              />
              <Input
                label="GRN number (optional)"
                value={form.grnNumber}
                onChange={(e) => {
                  const nextGrn = e.target.value;
                  setForm({
                    ...form,
                    grnNumber: nextGrn,
                    poMatched: form.poNumber.trim() && nextGrn.trim() ? form.poMatched : false,
                  });
                }}
                placeholder="Required for 3-way match"
              />
              <Input
                label="Issue date"
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
              />
              <Input
                label="Due date"
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>

            <div className="rounded-[12px] border border-hairline bg-canvas/80 px-3.5 py-2.5 text-xs text-muted">
              PO Match preview:{" "}
              <strong className="text-ink">
                {!form.poNumber.trim()
                  ? "No PO / Unmatched"
                  : !form.grnNumber.trim()
                  ? "PO only (No GRN) — 3-way match skipped"
                  : form.poMatched
                  ? "3-Way Matched"
                  : "PO + GRN linked (Variance / Pending check)"}
              </strong>
            </div>

            {/* Live GST + Validation preview */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-hairline bg-canvas p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-ink">GST Split Summary</p>
                <div className="flex justify-between text-muted">
                  <span>Taxable</span>
                  <span className="tabular-nums">{formatINR(liveTaxable)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>CGST ({liveGstRate / 2}%)</span>
                  <span className="tabular-nums">{formatINR(liveGst.cgst)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>SGST ({liveGstRate / 2}%)</span>
                  <span className="tabular-nums">{formatINR(liveGst.sgst)}</span>
                </div>
                <div className="flex justify-between border-t border-hairline pt-1.5 font-semibold text-ink">
                  <span>Invoice Total</span>
                  <span className="tabular-nums">
                    {formatINR(liveGst.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="rounded-[14px] border border-hairline bg-canvas p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-ink">Live Validation Checks</p>
                {liveChecks.map((chk) => (
                  <div
                    key={chk.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-1.5 text-ink-secondary">
                      {chk.passed ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                      )}
                      {chk.label}
                    </span>
                    <Badge tone={chk.passed ? "success" : "warning"}>
                      {chk.passed ? "Pass" : "Warn"}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </form>
        </div>
      </Modal>

      {/* Schedule payment modal */}
      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Schedule payment"
        description={
          scheduleTarget
            ? `Select payout date for ${scheduleTarget.vendor} (${formatINR(
                scheduleTarget.totalAmount
              )}).`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setScheduleTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (scheduleTarget) {
                  scheduleApInvoice(scheduleTarget.id, scheduleDate);
                  setScheduleTarget(null);
                }
              }}
            >
              Confirm schedule
            </Button>
          </>
        }
      >
        <Input
          label="Payment value date"
          type="date"
          value={scheduleDate}
          onChange={(e) => setScheduleDate(e.target.value)}
        />
      </Modal>

      {/* Reject modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject vendor invoice"
        description={
          rejectTarget
            ? `Provide a reason for rejecting ${rejectTarget.invoiceNo}.`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (rejectTarget) {
                  rejectApInvoice(rejectTarget.id, rejectReason.trim() || undefined);
                  setRejectTarget(null);
                }
              }}
            >
              Reject invoice
            </Button>
          </>
        }
      >
        <Input
          label="Reason (optional)"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Freight surcharge differs from PO rate card"
        />
      </Modal>
    </div>
  );
}
