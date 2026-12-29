import {
  ApCategory,
  ApInvoice,
  ApprovalLevel,
  ArInvoice,
  BankLine,
  BookEntry,
  ExpenseCategory,
  ExpenseClaim,
  FinanceSettings,
  MonthlyMisPoint,
  ReconMatch,
  ValidationCheck,
} from "./types";
import { csvEscape, formatINR, formatShortDate } from "./format";

export const DEMO_TODAY = "2026-12-26";

export const GSTIN_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const EXPENSE_POLICY_LIMITS: Record<ExpenseCategory, number> = {
  Travel: 18000,
  Meals: 3500,
  Software: 8000,
  "Office Supplies": 5000,
  "Client Entertainment": 12000,
  Telecom: 2500,
};

export const AP_CATEGORIES: ApCategory[] = [
  "Rent",
  "Software",
  "Logistics",
  "Raw Material",
  "Utilities",
  "Professional Services",
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Travel",
  "Meals",
  "Software",
  "Office Supplies",
  "Client Entertainment",
  "Telecom",
];

export function calculateGst(taxableAmount: number, gstRate: number) {
  const halfRate = gstRate / 2;
  const cgst = Math.round((taxableAmount * halfRate) / 100);
  const sgst = Math.round((taxableAmount * halfRate) / 100);
  const totalAmount = Math.round(taxableAmount + cgst + sgst);
  return { cgst, sgst, igst: 0, totalAmount };
}

export function getApprovalLevel(
  amount: number,
  settings: Pick<FinanceSettings, "autoApproveThreshold" | "managerThreshold">
): ApprovalLevel {
  if (amount <= settings.autoApproveThreshold) return "Auto";
  if (amount <= settings.managerThreshold) return "Manager";
  return "Finance Head";
}

export function validateGstin(gstin: string): boolean {
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export type PoMatchStatus = "matched" | "variance" | "pending-grn" | "unmatched";

export interface PoMatchMeta {
  status: PoMatchStatus;
  label: string;
  detailLabel: string;
  tone: "success" | "warning" | "neutral";
  canThreeWayMatch: boolean;
}

export function getPoMatchMeta(
  inv: Pick<ApInvoice, "poNumber" | "grnNumber" | "poMatched">
): PoMatchMeta {
  const hasPo = Boolean(inv.poNumber?.trim());
  const hasGrn = Boolean(inv.grnNumber?.trim());

  if (!hasPo) {
    return {
      status: "unmatched",
      label: "No PO / Unmatched",
      detailLabel: "No PO / Unmatched",
      tone: "neutral",
      canThreeWayMatch: false,
    };
  }
  if (!hasGrn) {
    return {
      status: "pending-grn",
      label: "PO only (No GRN)",
      detailLabel: "PO linked · Pending GRN",
      tone: "warning",
      canThreeWayMatch: false,
    };
  }
  if (inv.poMatched) {
    return {
      status: "matched",
      label: "Matched",
      detailLabel: "3-Way Matched",
      tone: "success",
      canThreeWayMatch: true,
    };
  }
  return {
    status: "variance",
    label: "Variance",
    detailLabel: "Variance Flagged",
    tone: "warning",
    canThreeWayMatch: true,
  };
}

export interface DashboardMetrics {
  cashPosition: number;
  payablesDueWeek: number;
  payablesDueCount: number;
  overdueAr: number;
  overdueArCount: number;
  apCount: number;
  pendingApCount: number;
  arCount: number;
  pendingExpenseCount: number;
  totalReconLines: number;
  matchedLines: number;
  suggestedLines: number;
  unmatchedLines: number;
  matchRate: number;
  matchedAvgConfidence: number;
  suggestedAvgConfidence: number;
}

export function computeDashboardMetrics(state: {
  apInvoices: ApInvoice[];
  arInvoices: ArInvoice[];
  reconMatches: ReconMatch[];
  expenses: ExpenseClaim[];
  settings: Pick<FinanceSettings, "baseCashBalance">;
}): DashboardMetrics {
  const collected = state.arInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const paidOut = state.apInvoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.totalAmount, 0);
  const reimbursed = state.expenses
    .filter((e) => e.status === "Reimbursed")
    .reduce((s, e) => s + e.amount, 0);
  const cashPosition = state.settings.baseCashBalance + collected - paidOut - reimbursed;

  const dueSoon = state.apInvoices
    .filter((i) => i.status !== "Paid" && i.status !== "Rejected")
    .filter((i) => Boolean(i.dueDate) && daysBetween(DEMO_TODAY, i.dueDate) <= 7);
  const payablesDueWeek = dueSoon.reduce((s, i) => s + i.totalAmount, 0);
  const payablesDueCount = dueSoon.length;

  const overdueArList = state.arInvoices.filter(
    (i) => i.status !== "Paid" && i.daysOverdue > 0
  );
  const overdueAr = overdueArList.reduce(
    (s, i) => s + Math.max(0, i.totalAmount - i.paidAmount),
    0
  );
  const overdueArCount = overdueArList.length;

  const pendingApCount = state.apInvoices.filter(
    (i) => i.status === "Pending Approval" || i.status === "Captured"
  ).length;
  const pendingExpenseCount = state.expenses.filter(
    (e) => e.status === "Pending Approval"
  ).length;

  const totalReconLines = state.reconMatches.length;
  const matchedList = state.reconMatches.filter(
    (m) => m.status === "auto-matched" || m.status === "accepted"
  );
  const suggestedList = state.reconMatches.filter((m) => m.status === "suggested");
  const unmatchedLines = state.reconMatches.filter((m) => m.status === "unmatched").length;
  const matchedLines = matchedList.length;
  const matchRate = totalReconLines
    ? Math.round((matchedLines / totalReconLines) * 100)
    : 0;
  const matchedAvgConfidence = matchedList.length
    ? Math.round(
        matchedList.reduce((s, m) => s + m.confidence, 0) / matchedList.length
      )
    : 0;
  const suggestedAvgConfidence = suggestedList.length
    ? Math.round(
        suggestedList.reduce((s, m) => s + m.confidence, 0) / suggestedList.length
      )
    : 0;

  return {
    cashPosition,
    payablesDueWeek,
    payablesDueCount,
    overdueAr,
    overdueArCount,
    apCount: state.apInvoices.length,
    pendingApCount,
    arCount: state.arInvoices.length,
    pendingExpenseCount,
    totalReconLines,
    matchedLines,
    suggestedLines: suggestedList.length,
    unmatchedLines,
    matchRate,
    matchedAvgConfidence,
    suggestedAvgConfidence,
  };
}

export function runInvoiceValidation(params: {
  invoiceNo: string;
  gstin: string;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  issueDate: string;
  dueDate: string;
  existingInvoiceNos: string[];
}): ValidationCheck[] {
  const cleanGstin = params.gstin.trim().toUpperCase();
  const gstinProvided = cleanGstin.length > 0;
  const gstinValid = gstinProvided && validateGstin(cleanGstin);
  const expectedTotal = Math.round(
    params.taxableAmount + params.cgst + params.sgst + params.igst
  );
  const mathValid = Math.abs(expectedTotal - Math.round(params.totalAmount)) <= 2;
  const isDuplicate =
    params.invoiceNo.trim().length > 0 &&
    params.existingInvoiceNos.some(
      (no) => no.trim().toLowerCase() === params.invoiceNo.trim().toLowerCase()
    );
  const dueProvided = params.dueDate.trim().length > 0;
  const issueTime = new Date(params.issueDate).getTime();
  const dueTime = new Date(params.dueDate).getTime();
  const dueSanity =
    dueProvided &&
    !Number.isNaN(issueTime) &&
    !Number.isNaN(dueTime) &&
    dueTime >= issueTime;

  return [
    {
      id: "chk-gstin",
      label: "GSTIN format",
      passed: gstinValid,
      detail: !gstinProvided
        ? "Not provided — enter vendor GSTIN for ITC verification"
        : gstinValid
        ? `Valid 15-char GSTIN (${cleanGstin})`
        : "GSTIN does not match statutory 15-character pattern",
    },
    {
      id: "chk-math",
      label: "Tax & total arithmetic",
      passed: mathValid,
      detail: mathValid
        ? `Taxable + CGST + SGST matches ${formatINR(params.totalAmount)}`
        : `Expected ${formatINR(expectedTotal)} vs billed ${formatINR(params.totalAmount)}`,
    },
    {
      id: "chk-due",
      label: "Due date sanity",
      passed: dueSanity,
      detail: !dueProvided
        ? "Not provided"
        : dueSanity
        ? `Due ${formatShortDate(params.dueDate)} is on or after issue date`
        : "Due date falls before invoice issue date",
    },
    {
      id: "chk-dup",
      label: "Duplicate invoice check",
      passed: !isDuplicate,
      detail: isDuplicate
        ? `Invoice ${params.invoiceNo} already exists in payables ledger`
        : "No duplicate invoice number found in FY 2026-27",
    },
  ];
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86400000);
}

export interface AgingBucketSummary {
  label: string;
  key: "current" | "1-30" | "31-60" | "60+";
  amount: number;
  count: number;
}

export function computeApAging(invoices: ApInvoice[]): AgingBucketSummary[] {
  const buckets: AgingBucketSummary[] = [
    { key: "current", label: "Current", amount: 0, count: 0 },
    { key: "1-30", label: "1–30 days", amount: 0, count: 0 },
    { key: "31-60", label: "31–60 days", amount: 0, count: 0 },
    { key: "60+", label: "60+ days", amount: 0, count: 0 },
  ];
  for (const inv of invoices) {
    if (inv.status === "Paid" || inv.status === "Rejected") continue;
    if (!inv.dueDate) {
      buckets[0].amount += inv.totalAmount;
      buckets[0].count += 1;
      continue;
    }
    const overdue = daysBetween(inv.dueDate, DEMO_TODAY);
    const idx = overdue <= 0 ? 0 : overdue <= 30 ? 1 : overdue <= 60 ? 2 : 3;
    buckets[idx].amount += inv.totalAmount;
    buckets[idx].count += 1;
  }
  return buckets;
}

export function computeArAging(invoices: ArInvoice[]): AgingBucketSummary[] {
  const buckets: AgingBucketSummary[] = [
    { key: "current", label: "Current", amount: 0, count: 0 },
    { key: "1-30", label: "1–30 days", amount: 0, count: 0 },
    { key: "31-60", label: "31–60 days", amount: 0, count: 0 },
    { key: "60+", label: "60+ days", amount: 0, count: 0 },
  ];
  for (const inv of invoices) {
    if (inv.status === "Paid") continue;
    const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
    const overdue = Math.max(0, daysBetween(inv.dueDate, DEMO_TODAY));
    const idx = overdue <= 0 ? 0 : overdue <= 30 ? 1 : overdue <= 60 ? 2 : 3;
    buckets[idx].amount += balance;
    buckets[idx].count += 1;
  }
  return buckets;
}

export function scoreReconPair(bank: BankLine, book: BookEntry): { score: number; reason: string } {
  if (bank.type !== book.type) return { score: 0, reason: "Direction mismatch" };

  let score = 0;
  const reasons: string[] = [];

  const diffAmt = Math.abs(bank.amount - book.amount);
  const amtRatio = book.amount === 0 ? 1 : diffAmt / book.amount;
  if (diffAmt === 0) {
    score += 55;
    reasons.push("Exact amount");
  } else if (amtRatio <= 0.01) {
    score += 42;
    reasons.push(`Amount within 1% (${formatINR(diffAmt)} / ${(amtRatio * 100).toFixed(2)}% diff)`);
  } else if (amtRatio <= 0.05) {
    score += 24;
    reasons.push(`Amount within 5% (${(amtRatio * 100).toFixed(2)}% diff)`);
  }

  const dayDiff = Math.abs(daysBetween(bank.date, book.date));
  if (dayDiff === 0) {
    score += 20;
    reasons.push("same day");
  } else if (dayDiff <= 2) {
    score += 15;
    reasons.push(`${dayDiff}d date drift`);
  } else if (dayDiff <= 5) {
    score += 8;
    reasons.push(`${dayDiff}d settlement lag`);
  }

  const refA = bank.reference.toLowerCase();
  const refB = book.reference.toLowerCase();
  const descA = bank.description.toLowerCase();
  const partyB = book.party.toLowerCase().split(" ")[0];
  if (refA === refB || (refA && refB && (refA.includes(refB) || refB.includes(refA)))) {
    score += 25;
    reasons.push("reference match");
  } else if (partyB.length > 2 && descA.includes(partyB)) {
    score += 16;
    reasons.push("counterparty name match");
  }

  return {
    score: Math.min(99, score),
    reason: reasons.length ? reasons.join(" · ") : "Low similarity",
  };
}

export function runAutoMatchSimulation(
  bankLines: BankLine[],
  bookEntries: BookEntry[],
  existingMatches: ReconMatch[]
): ReconMatch[] {
  const acceptedMap = new Map(
    existingMatches
      .filter((m) => m.status === "accepted")
      .map((m) => [m.bankLineId, m])
  );
  const usedBooks = new Set<string>(
    Array.from(acceptedMap.values())
      .map((m) => m.bookEntryId)
      .filter((id): id is string => Boolean(id))
  );

  const results: ReconMatch[] = [];

  for (const bank of bankLines) {
    const locked = acceptedMap.get(bank.id);
    if (locked) {
      results.push(locked);
      continue;
    }

    let bestEntry: BookEntry | null = null;
    let bestScore = 0;
    let bestReason = "No corresponding entry in books yet";

    for (const book of bookEntries) {
      if (usedBooks.has(book.id)) continue;
      const { score, reason } = scoreReconPair(bank, book);
      if (score > bestScore) {
        bestScore = score;
        bestEntry = book;
        bestReason = reason;
      }
    }

    if (bestEntry && bestScore >= 85) {
      usedBooks.add(bestEntry.id);
      results.push({
        id: `recon-${bank.id}`,
        bankLineId: bank.id,
        bookEntryId: bestEntry.id,
        confidence: bestScore,
        status: "auto-matched",
        reason: bestReason,
      });
    } else if (bestEntry && bestScore >= 55) {
      usedBooks.add(bestEntry.id);
      results.push({
        id: `recon-${bank.id}`,
        bankLineId: bank.id,
        bookEntryId: bestEntry.id,
        confidence: bestScore,
        status: "suggested",
        reason: bestReason,
      });
    } else {
      results.push({
        id: `recon-${bank.id}`,
        bankLineId: bank.id,
        bookEntryId: null,
        confidence: 0,
        status: "unmatched",
        reason:
          bank.type === "debit"
            ? "Unbooked bank charge or vendor debit — create journal entry"
            : "Unidentified inward remittance — map to customer invoice",
      });
    }
  }

  return results;
}

export function generateReminderDraft(
  invoice: ArInvoice,
  channel: "Email" | "WhatsApp",
  tone: FinanceSettings["reminderTone"],
  companyName: string
): { subject?: string; body: string } {
  const balance = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  const formattedBalance = formatINR(balance);
  const overdueText =
    invoice.daysOverdue > 0
      ? `${invoice.daysOverdue} days past due (${formatShortDate(invoice.dueDate)})`
      : `due on ${formatShortDate(invoice.dueDate)}`;

  if (channel === "WhatsApp") {
    if (tone === "firm") {
      return {
        body: `Hi ${invoice.customer} team — gentle escalation from ${companyName}. Invoice ${invoice.invoiceNo} for ${formattedBalance} is ${overdueText}. Please share the payment UTR today so we can keep your account current. Thank you!`,
      };
    }
    if (tone === "friendly") {
      return {
        body: `Hey ${invoice.customer}! Quick nudge from ${companyName} regarding invoice ${invoice.invoiceNo} (${formattedBalance}), ${overdueText}. Let us know if you need the PDF again or once transfer is scheduled!`,
      };
    }
    return {
      body: `Hello ${invoice.customer} team, this is a polite reminder from ${companyName} that invoice ${invoice.invoiceNo} for ${formattedBalance} is ${overdueText}. Kindly share the expected payment date at your convenience. Thanks!`,
    };
  }

  const subject =
    tone === "firm"
      ? `Action required: Overdue invoice ${invoice.invoiceNo} (${formattedBalance})`
      : `Payment reminder: Invoice ${invoice.invoiceNo} from ${companyName}`;

  const opening =
    tone === "firm"
      ? `We are following up regarding invoice ${invoice.invoiceNo}, which remains unpaid and is ${overdueText}.`
      : tone === "friendly"
      ? `Hope your week is going well! Dropping a quick note on invoice ${invoice.invoiceNo}, which is ${overdueText}.`
      : `I hope this message finds you well. This is a courteous reminder that invoice ${invoice.invoiceNo} is ${overdueText}.`;

  const body = `Dear ${invoice.customer} Accounts Team,

${opening}

• Invoice No: ${invoice.invoiceNo}
• Balance Due: ${formattedBalance}
• Description: ${invoice.description}
• Due Date: ${formatShortDate(invoice.dueDate)}

If the transfer has already been initiated, please reply with the UTR/reference number so our team can reconcile it promptly.

Warm regards,
Finance Team
${companyName}`;

  return { subject, body };
}

export interface VendorTemplate {
  vendor: string;
  vendorEmail: string;
  gstin: string;
  category: ApCategory;
  baseAmount: number;
  gstRate: number;
  lineItem: string;
}

export const SIMULATED_VENDOR_TEMPLATES: VendorTemplate[] = [
  {
    vendor: "CloudPeak Infra Pvt. Ltd.",
    vendorEmail: "billing@cloudpeak.in",
    gstin: "27AABCC4829K1Z5",
    category: "Software",
    baseAmount: 68500,
    gstRate: 18,
    lineItem: "Managed Kubernetes & RDS cluster — Dec 2026",
  },
  {
    vendor: "BlueDart Express Freight",
    vendorEmail: "ar@bluedart-demo.in",
    gstin: "29AAACB0417E1Z2",
    category: "Logistics",
    baseAmount: 24800,
    gstRate: 18,
    lineItem: "Inter-state air cargo & last-mile dispatch",
  },
  {
    vendor: "Mehta & Associates LLP",
    vendorEmail: "accounts@mehtallp.in",
    gstin: "07AAFFM9912R1Z8",
    category: "Professional Services",
    baseAmount: 112000,
    gstRate: 18,
    lineItem: "GST annual audit & statutory compliance advisory",
  },
  {
    vendor: "Shree Steel & Alloys",
    vendorEmail: "invoices@shreesteel.in",
    gstin: "24AABCS6712M1Z4",
    category: "Raw Material",
    baseAmount: 145000,
    gstRate: 18,
    lineItem: "CR Coil Grade-A hardware enclosures (Batch #88)",
  },
  {
    vendor: "BESCOM Commercial Power",
    vendorEmail: "corp-bill@bescom-demo.in",
    gstin: "29AAFCB8821D1Z9",
    category: "Utilities",
    baseAmount: 31400,
    gstRate: 5,
    lineItem: "Office electricity consumption — Meter #KA-2204",
  },
];

export type MisPeriod = "month" | "quarter" | "fy";

export function computeMisSummary(
  misSeries: MonthlyMisPoint[],
  apInvoices: ApInvoice[],
  arInvoices: ArInvoice[],
  expenses: ExpenseClaim[],
  period: MisPeriod
) {
  const sliceCount = period === "month" ? 1 : period === "quarter" ? 3 : misSeries.length;
  const sliced = misSeries.slice(-sliceCount);

  const baseRevenue = sliced.reduce((s, p) => s + p.revenue, 0);
  const baseCogs = sliced.reduce((s, p) => s + p.cogs, 0);
  const baseOpex = sliced.reduce((s, p) => s + p.opex, 0);
  const baseOutputGst = sliced.reduce((s, p) => s + p.outputGst, 0);
  const baseInputGst = sliced.reduce((s, p) => s + p.inputGst, 0);

  // Live adjustments from user actions on AP/AR/Expenses
  const liveCollected = arInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const livePaidAp = apInvoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.totalAmount, 0);
  const liveReimbursed = expenses
    .filter((e) => e.status === "Reimbursed" || e.status === "Approved")
    .reduce((s, e) => s + e.amount, 0);

  const liveInputCredit = apInvoices
    .filter((i) => i.status !== "Rejected")
    .reduce((s, i) => s + i.cgst + i.sgst + i.igst, 0);
  const liveOutputTax = arInvoices.reduce((s, i) => s + i.cgst + i.sgst, 0);

  const revenue = baseRevenue + Math.round(liveCollected * 0.12);
  const cogs = baseCogs + Math.round(livePaidAp * 0.08);
  const opex = baseOpex + Math.round(liveReimbursed * 0.35);
  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - opex;
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  const outputGst = period === "month" ? liveOutputTax : baseOutputGst + Math.round(liveOutputTax * 0.15);
  const inputGst = period === "month" ? liveInputCredit : baseInputGst + Math.round(liveInputCredit * 0.15);
  const netGstPayable = Math.max(0, outputGst - inputGst);

  const categoryTotals: Record<string, number> = {};
  for (const inv of apInvoices) {
    if (inv.status === "Rejected") continue;
    categoryTotals[inv.category] = (categoryTotals[inv.category] ?? 0) + inv.totalAmount;
  }
  for (const exp of expenses) {
    if (exp.status === "Rejected") continue;
    categoryTotals[exp.category] = (categoryTotals[exp.category] ?? 0) + exp.amount;
  }

  const categoryData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return {
    sliced,
    revenue,
    cogs,
    opex,
    grossProfit,
    netProfit,
    marginPct,
    outputGst,
    inputGst,
    netGstPayable,
    categoryData,
  };
}

export function buildApCsv(invoices: ApInvoice[]): string {
  const headers = [
    "Invoice No",
    "Vendor",
    "GSTIN",
    "Category",
    "Issue Date",
    "Due Date",
    "Taxable (INR)",
    "CGST (INR)",
    "SGST (INR)",
    "Total (INR)",
    "PO Number",
    "GRN Number",
    "PO Match",
    "Approval Level",
    "Status",
  ];
  const rows = invoices.map((i) =>
    [
      i.invoiceNo,
      i.vendor,
      i.gstin,
      i.category,
      i.issueDate,
      i.dueDate,
      i.taxableAmount,
      i.cgst,
      i.sgst,
      i.totalAmount,
      i.poNumber,
      i.grnNumber ?? "",
      getPoMatchMeta(i).label,
      i.approvalLevel,
      i.status,
    ]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export function buildArCsv(invoices: ArInvoice[]): string {
  const headers = [
    "Invoice No",
    "Customer",
    "GSTIN",
    "Issue Date",
    "Due Date",
    "Total (INR)",
    "Paid (INR)",
    "Balance (INR)",
    "Days Overdue",
    "Status",
    "Last Reminder",
  ];
  const rows = invoices.map((i) =>
    [
      i.invoiceNo,
      i.customer,
      i.gstin,
      i.issueDate,
      i.dueDate,
      i.totalAmount,
      i.paidAmount,
      Math.max(0, i.totalAmount - i.paidAmount),
      i.daysOverdue,
      i.status,
      i.lastReminderSent ?? "",
    ]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildTallyXml(invoices: ApInvoice[], companyName: string): string {
  const active = invoices.filter((i) => i.status !== "Rejected");
  const vouchers = active
    .map((inv) => {
      const dateStr = (inv.issueDate || DEMO_TODAY).replace(/-/g, "");
      const poInfo = inv.poNumber ? `PO: ${inv.poNumber}${inv.grnNumber ? ` / GRN: ${inv.grnNumber}` : ""}` : "No PO";
      const narration = `${inv.invoiceNo} | ${inv.category} | ${poInfo}${inv.gstin ? ` | GSTIN: ${inv.gstin}` : ""}`;
      return `      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Purchase" ACTION="Create">
          <DATE>${dateStr}</DATE>
          <VOUCHERTYPENAME>Purchase</VOUCHERTYPENAME>
          <REFERENCE>${xmlEscape(inv.invoiceNo)}</REFERENCE>
          <PARTYLEDGERNAME>${xmlEscape(inv.vendor)}</PARTYLEDGERNAME>
          <NARRATION>${xmlEscape(narration)}</NARRATION>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${xmlEscape(inv.vendor)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${inv.totalAmount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${xmlEscape(inv.category)} Expense</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${inv.taxableAmount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Input CGST</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${inv.cgst.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Input SGST</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${inv.sgst.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${xmlEscape(companyName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
${vouchers}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

export function buildReconCsv(
  matches: ReconMatch[],
  bankLines: BankLine[],
  bookEntries: BookEntry[]
): string {
  const headers = [
    "Status",
    "Confidence %",
    "Bank Date",
    "Bank Description",
    "Bank Ref",
    "Bank Type",
    "Bank Amount (INR)",
    "Book Date",
    "Book Party",
    "Book Ref",
    "Book Amount (INR)",
    "Variance (INR)",
    "Reason",
  ];
  const rows = matches.map((m) => {
    const bk = bankLines.find((b) => b.id === m.bankLineId);
    const br = m.bookEntryId
      ? bookEntries.find((e) => e.id === m.bookEntryId)
      : undefined;
    const variance = bk && br ? Math.abs(bk.amount - br.amount) : "";
    return [
      m.status,
      m.confidence,
      bk?.date ?? "",
      bk?.description ?? "",
      bk?.reference ?? "",
      bk?.type ?? "",
      bk?.amount ?? "",
      br?.date ?? "",
      br?.party ?? "",
      br?.reference ?? "",
      br?.amount ?? "",
      variance,
      m.reason,
    ]
      .map(csvEscape)
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}

export interface Gstr2bRow {
  invoice: ApInvoice;
  itcAmount: number;
  bucket: "eligible" | "blocked-gstin" | "hold-variance" | "hold-no-po";
  reason: string;
  daysSinceIssue: number;
  rule37Risk: boolean;
}

export function computeGstr2bStatus(invoices: ApInvoice[]) {
  const rows: Gstr2bRow[] = invoices
    .filter((i) => i.status !== "Rejected")
    .map((inv) => {
      const itcAmount = inv.cgst + inv.sgst + inv.igst;
      const gstinValid = Boolean(inv.gstin.trim()) && validateGstin(inv.gstin);
      const poMeta = getPoMatchMeta(inv);
      const daysSinceIssue = inv.issueDate
        ? Math.max(0, daysBetween(inv.issueDate, DEMO_TODAY))
        : 0;
      const rule37Risk = inv.status !== "Paid" && daysSinceIssue >= 150;

      if (!gstinValid) {
        return {
          invoice: inv,
          itcAmount,
          bucket: "blocked-gstin",
          reason: !inv.gstin.trim()
            ? "Missing GSTIN — ITC cannot be claimed"
            : "Invalid GSTIN format — verify before filing",
          daysSinceIssue,
          rule37Risk,
        };
      }
      if (!poMeta.canThreeWayMatch) {
        return {
          invoice: inv,
          itcAmount,
          bucket: "hold-no-po",
          reason: !inv.poNumber.trim()
            ? "No PO / Unmatched — awaiting review"
            : "Pending GRN — 3-way check incomplete",
          daysSinceIssue,
          rule37Risk,
        };
      }
      if (poMeta.status === "variance") {
        return {
          invoice: inv,
          itcAmount,
          bucket: "hold-variance",
          reason: "PO rate/qty variance — hold ITC claim",
          daysSinceIssue,
          rule37Risk,
        };
      }
      return {
        invoice: inv,
        itcAmount,
        bucket: "eligible",
        reason: "Valid GSTIN & 3-way matched — ready for GSTR-2B",
        daysSinceIssue,
        rule37Risk,
      };
    });

  const totalItc = rows.reduce((s, r) => s + r.itcAmount, 0);
  const eligibleItc = rows
    .filter((r) => r.bucket === "eligible")
    .reduce((s, r) => s + r.itcAmount, 0);
  const blockedItc = rows
    .filter((r) => r.bucket === "blocked-gstin")
    .reduce((s, r) => s + r.itcAmount, 0);
  const heldItc = rows
    .filter((r) => r.bucket === "hold-no-po" || r.bucket === "hold-variance")
    .reduce((s, r) => s + r.itcAmount, 0);

  return { rows, totalItc, eligibleItc, blockedItc, heldItc };
}

export interface TdsRow {
  invoice: ApInvoice;
  section: string;
  ratePct: number;
  tdsAmount: number;
  netPayable: number;
  note: string;
}

const TDS_RULES: Record<
  ApCategory,
  { section: string; ratePct: number; threshold: number; note: string }
> = {
  Rent: {
    section: "194I(b)",
    ratePct: 10,
    threshold: 240000,
    note: "Building/office lease above ₹2.4L p.a.",
  },
  "Professional Services": {
    section: "194J",
    ratePct: 10,
    threshold: 30000,
    note: "Audit, legal, advisory above ₹30k",
  },
  Logistics: {
    section: "194C",
    ratePct: 2,
    threshold: 30000,
    note: "Contractor freight (company payee)",
  },
  Software: {
    section: "194J (tech)",
    ratePct: 2,
    threshold: 30000,
    note: "Indicative 2% technical service preview",
  },
  "Raw Material": {
    section: "N/A",
    ratePct: 0,
    threshold: 5000000,
    note: "Goods purchase (194Q applies >₹50L)",
  },
  Utilities: {
    section: "N/A",
    ratePct: 0,
    threshold: 0,
    note: "Power/telecom typically exempt",
  },
};

export function computeTdsRegister(invoices: ApInvoice[]) {
  const rows: TdsRow[] = invoices
    .filter((i) => i.status !== "Rejected")
    .map((inv) => {
      const rule = TDS_RULES[inv.category];
      const applies = rule.ratePct > 0 && inv.taxableAmount >= rule.threshold;
      const tdsAmount = applies
        ? Math.round((inv.taxableAmount * rule.ratePct) / 100)
        : 0;
      return {
        invoice: inv,
        section: applies ? rule.section : "Exempt / Below cap",
        ratePct: applies ? rule.ratePct : 0,
        tdsAmount,
        netPayable: inv.totalAmount - tdsAmount,
        note: rule.note,
      };
    });

  const totalTds = rows.reduce((s, r) => s + r.tdsAmount, 0);
  const totalGross = rows.reduce((s, r) => s + r.invoice.totalAmount, 0);
  const totalNet = rows.reduce((s, r) => s + r.netPayable, 0);
  return { rows, totalTds, totalGross, totalNet };
}

export function buildTdsCsv(rows: TdsRow[]): string {
  const headers = [
    "Invoice No",
    "Vendor",
    "GSTIN",
    "Category",
    "Taxable (INR)",
    "Total (INR)",
    "TDS Section",
    "TDS Rate %",
    "TDS Amount (INR)",
    "Net Payable (INR)",
    "Note",
  ];
  const lines = rows.map((r) =>
    [
      r.invoice.invoiceNo,
      r.invoice.vendor,
      r.invoice.gstin,
      r.invoice.category,
      r.invoice.taxableAmount,
      r.invoice.totalAmount,
      r.section,
      r.ratePct,
      r.tdsAmount,
      r.netPayable,
      r.note,
    ]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

export function buildMisCsv(
  period: MisPeriod,
  summary: ReturnType<typeof computeMisSummary>,
  companyName: string
): string {
  const lines = [
    `Company,${csvEscape(companyName)}`,
    `Period,${csvEscape(period.toUpperCase())}`,
    `Generated,${DEMO_TODAY}`,
    "",
    "P&L Summary,Amount (INR)",
    `Revenue,${summary.revenue}`,
    `COGS,${summary.cogs}`,
    `Gross Profit,${summary.grossProfit}`,
    `Operating Expenses,${summary.opex}`,
    `Net Profit,${summary.netProfit}`,
    `Net Margin %,${summary.marginPct.toFixed(1)}%`,
    "",
    "GST Summary,Amount (INR)",
    `Output GST,${summary.outputGst}`,
    `Input Tax Credit,${summary.inputGst}`,
    `Net GST Payable,${summary.netGstPayable}`,
    "",
    "Month,Revenue,COGS,Opex,Inflow,Outflow",
    ...summary.sliced.map((p) =>
      [p.month, p.revenue, p.cogs, p.opex, p.inflow, p.outflow].join(",")
    ),
  ];
  return lines.join("\n");
}
