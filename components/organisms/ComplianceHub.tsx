"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  FileCode2,
  ShieldCheck,
  AlertTriangle,
  Ban,
  ArrowUpRight,
  CheckCircle2,
  CalendarClock,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  buildTallyXml,
  buildTdsCsv,
  computeGstr2bSideBySide,
  computeGstSummary,
  computeTdsRegister,
} from "@/lib/finance";
import { downloadFile, formatINR, formatShortDate } from "@/lib/format";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Chip } from "@/components/atoms/Chip";
import { CsvImportTab } from "@/components/organisms/CsvImportTab";
import { cn } from "@/lib/cn";

type ComplianceTab = "gstr2b" | "sidebyside" | "tds" | "calendar" | "tally" | "import";

export function ComplianceHub() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const complianceFilings = useFinanceStore((s) => s.complianceFilings);
  const markFilingFiled = useFinanceStore((s) => s.markFilingFiled);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [tab, setTab] = useState<ComplianceTab>("gstr2b");
  const [itcFilter, setItcFilter] = useState<string>("all");

  const gst = useMemo(
    () => computeGstSummary(apInvoices, arInvoices),
    [apInvoices, arInvoices]
  );
  const sideBySide = useMemo(() => computeGstr2bSideBySide(apInvoices), [apInvoices]);
  const tds = useMemo(
    () => computeTdsRegister(apInvoices, paymentRuns),
    [apInvoices, paymentRuns]
  );
  const xmlPreview = useMemo(
    () => buildTallyXml(apInvoices, companyName),
    [apInvoices, companyName]
  );

  const filteredGstrRows = useMemo(() => {
    if (itcFilter === "all") return gst.rows;
    if (itcFilter === "held") {
      return gst.rows.filter(
        (r) =>
          r.bucket === "hold-no-po" ||
          r.bucket === "hold-variance" ||
          r.bucket === "hold-missing-2b"
      );
    }
    if (itcFilter === "blocked") {
      return gst.rows.filter(
        (r) => r.bucket === "blocked-gstin" || r.bucket === "blocked-17-5"
      );
    }
    return gst.rows.filter((r) => r.bucket === itcFilter);
  }, [gst.rows, itcFilter]);

  const handleDownloadTds = () => {
    downloadFile(
      "sentient-tds-register.csv",
      buildTdsCsv(tds.rows),
      "text/csv;charset=utf-8"
    );
    pushToast({
      title: "TDS register exported",
      description: `${tds.rows.length} payables written to CSV`,
      tone: "success",
    });
  };

  const handleDownloadTally = () => {
    downloadFile(
      "sentient-tally-vouchers.xml",
      xmlPreview,
      "application/xml;charset=utf-8"
    );
    const activeCount = apInvoices.filter((i) => i.status !== "Rejected").length;
    pushToast({
      title: "TallyPrime XML downloaded",
      description: `${activeCount} Purchase vouchers ready for import`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-5">
      {/* Top KPI summary — single source of truth shared with Landing & Reports */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-[18px] border border-hairline bg-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-muted">Output GST</p>
          <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
            {formatINR(gst.outputGst)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            From {arInvoices.length} sales invoices
          </p>
        </div>
        <div className="rounded-[18px] border border-success-border bg-success-soft/55 p-4 shadow-xs">
          <p className="text-xs font-medium text-success-dark">Eligible ITC</p>
          <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
            {formatINR(gst.eligibleItc)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            Valid GSTIN + 3-way matched
          </p>
        </div>
        <div className="rounded-[18px] border border-amber-border bg-amber-soft/65 p-4 shadow-xs">
          <p className="text-xs font-medium text-amber">Held ITC</p>
          <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
            {formatINR(gst.heldItc)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            Variance, no PO, or missing 2B
          </p>
        </div>
        <div className="rounded-[18px] border border-clay-border bg-clay-soft/60 p-4 shadow-xs">
          <p className="text-xs font-medium text-clay">Blocked ITC</p>
          <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
            {formatINR(gst.blockedItc)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            Missing GSTIN / Sec 17(5)
          </p>
        </div>
        <div className="col-span-2 rounded-[18px] border border-accent-border bg-accent-soft/65 p-4 shadow-xs lg:col-span-1">
          <p className="text-xs font-semibold text-accent">Net GST Payable</p>
          <p className="mt-1 text-xl font-bold text-accent tabular-nums">
            {formatINR(gst.netGstPayable)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            Output − Eligible ITC
          </p>
        </div>
      </div>

      {/* Mode tabs + primary actions */}
      <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          <Chip active={tab === "gstr2b"} onClick={() => setTab("gstr2b")}>
            GSTR-2B ITC Match
          </Chip>
          <Chip active={tab === "sidebyside"} onClick={() => setTab("sidebyside")}>
            2B Side-by-Side (17(5) / Rule 37)
          </Chip>
          <Chip active={tab === "tds"} onClick={() => setTab("tds")}>
            TDS Register (194C/I/J)
          </Chip>
          <Chip active={tab === "calendar"} onClick={() => setTab("calendar")}>
            Compliance Calendar
          </Chip>
          <Chip active={tab === "import"} onClick={() => setTab("import")}>
            Import CSV Bills
          </Chip>
          <Chip active={tab === "tally"} onClick={() => setTab("tally")}>
            TallyPrime XML Export
          </Chip>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/reports?tab=compliance"
            className="inline-flex items-center gap-1 rounded-pill border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-accent hover:border-accent-border hover:bg-accent-soft transition-colors whitespace-nowrap"
          >
            Reports → TDS &amp; Compliance
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {tab === "tds" && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownloadTds}
            >
              Export TDS CSV
            </Button>
          )}
          <Button
            size="sm"
            leftIcon={<FileCode2 className="h-4 w-4" />}
            onClick={handleDownloadTally}
          >
            Download Tally XML
          </Button>
        </div>
      </div>

      {/* Tab 1: GSTR-2B ITC Match */}
      {tab === "gstr2b" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={itcFilter === "all"} count={gst.rows.length} onClick={() => setItcFilter("all")}>
              All bills
            </Chip>
            <Chip
              active={itcFilter === "eligible"}
              count={gst.rows.filter((r) => r.bucket === "eligible").length}
              onClick={() => setItcFilter("eligible")}
            >
              Eligible
            </Chip>
            <Chip
              active={itcFilter === "held"}
              count={
                gst.rows.filter(
                  (r) =>
                    r.bucket === "hold-no-po" ||
                    r.bucket === "hold-variance" ||
                    r.bucket === "hold-missing-2b"
                ).length
              }
              onClick={() => setItcFilter("held")}
            >
              Held (2B / Variance)
            </Chip>
            <Chip
              active={itcFilter === "blocked"}
              count={
                gst.rows.filter(
                  (r) => r.bucket === "blocked-gstin" || r.bucket === "blocked-17-5"
                ).length
              }
              onClick={() => setItcFilter("blocked")}
            >
              Blocked (GSTIN / 17(5))
            </Chip>
          </div>

          <div className="overflow-hidden rounded-card border border-hairline bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-4 py-3">Vendor / Invoice</th>
                    <th className="px-4 py-3">GSTIN</th>
                    <th className="px-4 py-3">Issue Date</th>
                    <th className="px-4 py-3 text-right">Input GST (ITC)</th>
                    <th className="px-4 py-3">ITC Status</th>
                    <th className="px-4 py-3">Compliance Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/80">
                  {filteredGstrRows.map((row) => (
                    <tr key={row.invoice.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/invoices/${row.invoice.id}`}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                        >
                          {row.invoice.vendor}
                          <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                        </Link>
                        <p className="text-xs text-muted tabular-nums">
                          {row.invoice.invoiceNo}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium tabular-nums text-ink-secondary">
                        {row.invoice.gstin || (
                          <span className="text-clay font-semibold">Not provided</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-muted whitespace-nowrap">
                        <div>{formatShortDate(row.invoice.issueDate)}</div>
                        {row.rule37Risk && (
                          <span className="text-[11px] font-semibold text-clay">
                            Rule 37 risk ({row.daysSinceIssue}d)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={row.itcAmount} className="font-semibold text-ink" />
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          tone={
                            row.bucket === "eligible"
                              ? "success"
                              : row.bucket === "blocked-gstin" ||
                                row.bucket === "blocked-17-5"
                              ? "danger"
                              : "warning"
                          }
                          dot
                        >
                          {row.bucket === "eligible" ? (
                            <>
                              <ShieldCheck className="h-3 w-3" /> Eligible
                            </>
                          ) : row.bucket === "blocked-17-5" ? (
                            <>
                              <Ban className="h-3 w-3" /> Blocked 17(5)
                            </>
                          ) : row.bucket === "blocked-gstin" ? (
                            <>
                              <Ban className="h-3 w-3" /> Blocked
                            </>
                          ) : row.bucket === "hold-missing-2b" ? (
                            <>
                              <AlertTriangle className="h-3 w-3" /> Missing 2B
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-3 w-3" /> Held
                            </>
                          )}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: TDS Register */}
      {tab === "tds" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[16px] border border-hairline bg-surface p-4">
              <p className="text-xs font-medium text-muted">Gross Vendor Bills</p>
              <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
                {formatINR(tds.totalGross)}
              </p>
            </div>
            <div className="rounded-[16px] border border-amber-border bg-amber-soft/65 p-4">
              <p className="text-xs font-medium text-amber">Indicative TDS Provision</p>
              <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
                {formatINR(tds.totalTds)}
              </p>
            </div>
            <div className="rounded-[16px] border border-accent-border bg-accent-soft/55 p-4">
              <p className="text-xs font-medium text-accent">Net Payout After TDS</p>
              <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
                {formatINR(tds.totalNet)}
              </p>
            </div>
          </div>

          <p className="text-xs text-muted">
            Indicative calculation preview based on bill category &amp; single-invoice threshold (194I Rent, 194J Professional/Tech Services, 194C Freight). Verify cumulative party thresholds and lower-deduction certificates with your CA before filing Form 26Q.
          </p>

          <div className="overflow-hidden rounded-card border border-hairline bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-4 py-3">Vendor / Invoice</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Section</th>
                    <th className="px-4 py-3">Run ID</th>
                    <th className="px-4 py-3 text-right">Taxable</th>
                    <th className="px-4 py-3 text-right">TDS Rate</th>
                    <th className="px-4 py-3 text-right">TDS Amount</th>
                    <th className="px-4 py-3 text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/80">
                  {tds.rows.map((r) => (
                    <tr key={r.invoice.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/invoices/${r.invoice.id}`}
                          className="font-medium text-ink hover:text-accent"
                        >
                          {r.invoice.vendor}
                        </Link>
                        <p className="text-xs text-muted tabular-nums">
                          {r.invoice.invoiceNo}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {r.invoice.category}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={r.ratePct > 0 ? "amber" : "neutral"}>
                          {r.section}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        {r.runNo ? (
                          <Badge tone="accent" className="tabular-nums">
                            {r.runNo}
                          </Badge>
                        ) : (
                          <span className="text-subtle">Preview</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={r.invoice.taxableAmount} className="text-ink-secondary" />
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-medium tabular-nums text-muted">
                        {r.ratePct > 0 ? `${r.ratePct}%` : "0%"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount
                          value={r.tdsAmount}
                          className={cn(
                            "font-semibold",
                            r.tdsAmount > 0 ? "text-amber" : "text-subtle"
                          )}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={r.netPayable} className="font-semibold text-ink" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Side-by-Side Purchase Register vs GSTR-2B */}
      {tab === "sidebyside" && (
        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          <div className="border-b border-hairline bg-canvas px-5 py-3">
            <h2 className="text-sm font-semibold text-ink">
              Purchase Register vs GSTR-2B (with Sec 17(5) &amp; Rule 37 180-day countdown)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-canvas/50 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Purchase Register (Books)</th>
                  <th className="px-4 py-3 text-right">Book ITC</th>
                  <th className="px-4 py-3">GSTR-2B Match Tag</th>
                  <th className="px-4 py-3 text-center">Rule 37 (180d)</th>
                  <th className="px-4 py-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/70">
                {sideBySide.map((r) => (
                  <tr key={r.invoice.id} className="hover:bg-surface-hover">
                    <td className="px-4 py-3">
                      <Link href={`/invoices/${r.invoice.id}`} className="font-semibold text-ink hover:text-accent">
                        {r.invoice.vendor}
                      </Link>
                      <p className="text-muted tabular-nums">
                        {r.invoice.invoiceNo} · {r.invoice.gstin || "No GSTIN"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Amount value={r.itcAmount} className="font-semibold text-ink" />
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          r.status2b === "Matched"
                            ? "success"
                            : r.status2b === "Blocked u/s 17(5)"
                            ? "danger"
                            : r.status2b === "Missing in 2B"
                            ? "clay"
                            : "warning"
                        }
                        dot
                      >
                        {r.status2b}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      {r.rule37DaysLeft === null ? (
                        <span className="text-success-dark font-medium">Paid</span>
                      ) : (
                        <span className={r.rule37DaysLeft <= 30 ? "font-semibold text-danger-dark" : "text-muted"}>
                          {r.rule37DaysLeft}d left
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted">{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Compliance Filing Calendar */}
      {tab === "calendar" && (
        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-canvas px-5 py-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                GST &amp; TDS Statutory Filing Calendar
              </h2>
            </div>
            <Link
              href="/reports?tab=compliance"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Open full Reports → TDS &amp; Compliance →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-canvas/50 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Return</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/70">
                {complianceFilings.map((f) => (
                  <tr key={f.id} className="hover:bg-surface-hover">
                    <td className="px-4 py-3 font-semibold text-ink">{f.returnType}</td>
                    <td className="px-4 py-3 text-ink-secondary">{f.period}</td>
                    <td className="px-4 py-3 text-muted tabular-nums">
                      {formatShortDate(f.dueDate)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          f.status === "Filed"
                            ? "success"
                            : f.status === "Overdue"
                            ? "danger"
                            : "warning"
                        }
                        dot
                      >
                        {f.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {f.status === "Filed" ? (
                        <span className="text-[11px] text-subtle tabular-nums">
                          {f.reference}
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<CheckCircle2 className="h-3 w-3" />}
                          onClick={() => markFilingFiled(f.id)}
                        >
                          Mark filed
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Always-visible quick Compliance Calendar preview below main tab */}
      {tab !== "calendar" && (
        <section className="rounded-card border border-hairline bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-ink">
                Upcoming Compliance Deadlines
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTab("calendar")}
                className="text-xs font-medium text-ink-secondary hover:text-accent"
              >
                View full calendar ({complianceFilings.length})
              </button>
              <Link
                href="/reports?tab=compliance"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Reports → TDS &amp; Compliance →
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {complianceFilings
              .filter((f) => f.status !== "Filed")
              .slice(0, 4)
              .map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-hairline bg-canvas px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{f.returnType}</p>
                    <p className="truncate text-[11px] text-muted tabular-nums">
                      {f.period} · {formatShortDate(f.dueDate)}
                    </p>
                  </div>
                  <Badge
                    tone={f.status === "Overdue" ? "danger" : "warning"}
                    className="shrink-0"
                    dot
                  >
                    {f.status}
                  </Badge>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Tab: CSV Import Simulation */}
      {tab === "import" && <CsvImportTab />}

      {/* Tab 3: TallyPrime XML Export */}
      {tab === "tally" && (
        <div className="space-y-4 rounded-card border border-hairline bg-surface p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                TallyPrime Purchase Voucher XML
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Generated directly from {gst.rows.length} non-rejected payables for{" "}
                <strong className="text-ink">{companyName}</strong>. Import via Gateway of Tally → Import → Vouchers.
              </p>
            </div>
            <Button
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownloadTally}
            >
              Download .xml
            </Button>
          </div>
          <pre className="max-h-[440px] overflow-auto rounded-[14px] border border-hairline bg-canvas p-4 font-mono text-[11.5px] leading-relaxed text-ink-secondary">
            {xmlPreview}
          </pre>
        </div>
      )}
    </div>
  );
}
