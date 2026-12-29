import {
  ActivityEvent,
  ApCategory,
  ApInvoice,
  ApprovalLevel,
  ArInvoice,
  BankLine,
  BookEntry,
  BudgetLine,
  ComplianceFiling,
  ExpenseCategory,
  ExpenseClaim,
  FinanceSettings,
  FinanceStateData,
  GoodsReceivedNote,
  ItcMismatch,
  MonthlyMisPoint,
  PaymentRun,
  PurchaseOrder,
  ReconMatch,
  RiskFlag,
  ValidationCheck,
} from "./types";
import { csvEscape, formatINR, formatShortDate, getTodayIso } from "./format";

export { getTodayIso };
export const DEMO_TODAY = "2026-12-26";
export const DEMO_NOW_ISO = "2026-12-26T21:00:00+05:30";

function utcDayNumber(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!m) return NaN;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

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
  const totalGst = Math.round((taxableAmount * gstRate) / 100);
  const cgst = Math.floor(totalGst / 2);
  const sgst = totalGst - cgst;
  const totalAmount = Math.round(taxableAmount + totalGst);
  return { cgst, sgst, igst: 0, totalAmount };
}

export function getArOverdueDays(
  inv: Pick<ArInvoice, "dueDate" | "status">
): number {
  if (inv.status === "Paid" || inv.status === "Draft" || !inv.dueDate) return 0;
  const todayDay = utcDayNumber(getTodayIso());
  const dueDay = utcDayNumber(inv.dueDate);
  if (Number.isNaN(todayDay) || Number.isNaN(dueDay)) return 0;
  return Math.max(0, todayDay - dueDay);
}

export function findDuplicateApInvoice(
  existing: ApInvoice[],
  candidate: {
    vendor: string;
    invoiceNo: string;
    taxableAmount: number;
    issueDate: string;
  }
): { match: ApInvoice; reason: string } | null {
  const normVendor = candidate.vendor.trim().toLowerCase();
  const normInvNo = candidate.invoiceNo.trim().toLowerCase();
  const normAmt = Math.round(candidate.taxableAmount);
  const normDate = (candidate.issueDate || "").trim();

  if (!normVendor) return null;

  for (const inv of existing) {
    if (inv.vendor.trim().toLowerCase() !== normVendor) continue;
    if (normInvNo && inv.invoiceNo.trim().toLowerCase() === normInvNo) {
      return {
        match: inv,
        reason: `Duplicate vendor + invoice number (${inv.vendor} · ${inv.invoiceNo})`,
      };
    }
    if (
      normAmt > 0 &&
      Math.round(inv.taxableAmount) === normAmt &&
      normDate &&
      (inv.issueDate || "").trim() === normDate
    ) {
      return {
        match: inv,
        reason: `Duplicate vendor + amount + date (${inv.vendor} · ${formatINR(normAmt)} · ${normDate})`,
      };
    }
  }
  return null;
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
  payablesOverdueAmount: number;
  payablesOverdueCount: number;
  payablesDue7dAmount: number;
  payablesDue7dCount: number;
  totalReceivables: number;
  draftArCount: number;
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
  const activeAr = state.arInvoices.filter((i) => i.status !== "Draft");
  const draftArCount = state.arInvoices.length - activeAr.length;
  const collected = activeAr.reduce((s, i) => s + i.paidAmount, 0);
  const paidOut = state.apInvoices
    .filter((i) => i.status === "Paid")
    .reduce(
      (s, i) =>
        s +
        (i.payments.length > 0
          ? i.payments.reduce((ps, p) => ps + p.amount, 0)
          : i.totalAmount),
      0
    );
  const reimbursed = state.expenses
    .filter((e) => e.status === "Reimbursed")
    .reduce((s, e) => s + e.amount, 0);
  const cashPosition = state.settings.baseCashBalance + collected - paidOut - reimbursed;

  const openAp = state.apInvoices.filter(
    (i) => i.status !== "Paid" && i.status !== "Rejected" && Boolean(i.dueDate)
  );
  const overdueAp = openAp.filter((i) => daysBetween(DEMO_TODAY, i.dueDate) < 0);
  const due7dOnlyAp = openAp.filter((i) => {
    const d = daysBetween(DEMO_TODAY, i.dueDate);
    return d >= 0 && d <= 7;
  });
  const payablesOverdueAmount = overdueAp.reduce((s, i) => s + i.totalAmount, 0);
  const payablesOverdueCount = overdueAp.length;
  const payablesDue7dAmount = due7dOnlyAp.reduce((s, i) => s + i.totalAmount, 0);
  const payablesDue7dCount = due7dOnlyAp.length;
  const payablesDueWeek = payablesOverdueAmount + payablesDue7dAmount;
  const payablesDueCount = payablesOverdueCount + payablesDue7dCount;

  const totalReceivables = activeAr
    .filter((i) => i.status !== "Paid")
    .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);

  const overdueArList = activeAr.filter(
    (i) => i.status !== "Paid" && getArOverdueDays(i) > 0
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
    payablesOverdueAmount,
    payablesOverdueCount,
    payablesDue7dAmount,
    payablesDue7dCount,
    totalReceivables,
    draftArCount,
    overdueAr,
    overdueArCount,
    apCount: state.apInvoices.length,
    pendingApCount,
    arCount: activeAr.length,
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
    if (inv.status === "Paid" || inv.status === "Draft") continue;
    const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
    const overdue = getArOverdueDays(inv);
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
  companyName: string,
  stage?: "day1" | "day7" | "day15"
): { subject?: string; body: string } {
  const balance = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  const formattedBalance = formatINR(balance);
  const overdueDays = getArOverdueDays(invoice);
  const overdueText =
    overdueDays > 0
      ? `${overdueDays} days past due (${formatShortDate(invoice.dueDate)})`
      : `due on ${formatShortDate(invoice.dueDate)}`;

  const effectiveStage =
    stage ??
    (overdueDays > 14 ? "day15" : overdueDays > 6 ? "day7" : "day1");

  if (channel === "WhatsApp") {
    if (effectiveStage === "day15") {
      return {
        body: `Urgent escalation from ${companyName} (Day 15 notice): Invoice ${invoice.invoiceNo} for ${formattedBalance} is ${overdueText}. Please share the payment UTR or confirm a committed settlement date today to avoid account hold.`,
      };
    }
    if (effectiveStage === "day7" || tone === "firm") {
      return {
        body: `Hi ${invoice.customer} team — Day 7 follow-up from ${companyName}. Invoice ${invoice.invoiceNo} for ${formattedBalance} is ${overdueText}. Kindly share the NEFT/RTGS UTR or expected release date today. Thank you!`,
      };
    }
    if (tone === "friendly") {
      return {
        body: `Hey ${invoice.customer}! Quick nudge from ${companyName} regarding invoice ${invoice.invoiceNo} (${formattedBalance}), ${overdueText}. Let us know if you need the PDF again or once transfer is scheduled!`,
      };
    }
    return {
      body: `Hello ${invoice.customer} team, this is a polite Day 1 reminder from ${companyName} that invoice ${invoice.invoiceNo} for ${formattedBalance} is ${overdueText}. Kindly share the expected payment date at your convenience. Thanks!`,
    };
  }

  const subject =
    effectiveStage === "day15"
      ? `Final escalation (Day 15): Overdue invoice ${invoice.invoiceNo} (${formattedBalance})`
      : effectiveStage === "day7" || tone === "firm"
      ? `Action required (Day 7 follow-up): Overdue invoice ${invoice.invoiceNo} (${formattedBalance})`
      : `Payment reminder (Day 1): Invoice ${invoice.invoiceNo} from ${companyName}`;

  const opening =
    effectiveStage === "day15"
      ? `Despite earlier reminders, invoice ${invoice.invoiceNo} remains unpaid and is ${overdueText}. Please treat this as a final escalation and confirm immediate settlement or a firm payment date.`
      : effectiveStage === "day7" || tone === "firm"
      ? `This is our Day 7 follow-up regarding invoice ${invoice.invoiceNo}, which remains unpaid and is ${overdueText}. Please share the expected payout schedule.`
      : tone === "friendly"
      ? `Hope your week is going well! Dropping a quick note on invoice ${invoice.invoiceNo}, which is ${overdueText}.`
      : `I hope this message finds you well. This is a courteous Day 1 reminder that invoice ${invoice.invoiceNo} is ${overdueText}.`;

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

export interface GstSummary {
  outputGst: number;
  eligibleItc: number;
  heldItc: number;
  blockedItc: number;
  totalItc: number;
  netGstPayable: number;
  rows: Gstr2bRow[];
}

/**
 * Single source of truth for GST across Landing, /compliance, /reports (Month/Quarter/FY) & Copilot.
 * Net GST Payable = Output GST − Eligible ITC ONLY. Held & Blocked ITC are never subtracted.
 */
export function computeGstSummary(
  apInvoices: ApInvoice[],
  arInvoices: ArInvoice[]
): GstSummary {
  const gstr2b = computeGstr2bStatus(apInvoices);
  const outputGst = arInvoices
    .filter((i) => i.status !== "Draft")
    .reduce((s, i) => s + i.cgst + i.sgst, 0);
  const netGstPayable = Math.max(0, outputGst - gstr2b.eligibleItc);
  return {
    outputGst,
    eligibleItc: gstr2b.eligibleItc,
    heldItc: gstr2b.heldItc,
    blockedItc: gstr2b.blockedItc,
    totalItc: gstr2b.totalItc,
    netGstPayable,
    rows: gstr2b.rows,
  };
}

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

  // Live adjustments from user actions on AP/AR/Expenses (exclude Draft AR)
  const liveCollected = arInvoices
    .filter((i) => i.status !== "Draft")
    .reduce((s, i) => s + i.paidAmount, 0);
  const livePaidAp = apInvoices
    .filter((i) => i.status === "Paid")
    .reduce(
      (s, i) =>
        s +
        (i.payments.length > 0
          ? i.payments.reduce((ps, p) => ps + p.amount, 0)
          : i.totalAmount),
      0
    );
  const liveReimbursed = expenses
    .filter((e) => e.status === "Reimbursed" || e.status === "Approved")
    .reduce((s, e) => s + e.amount, 0);

  const revenue = baseRevenue + Math.round(liveCollected * 0.12);
  const cogs = baseCogs + Math.round(livePaidAp * 0.08);
  const opex = baseOpex + Math.round(liveReimbursed * 0.35);
  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - opex;
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  // Single GST source of truth across Month, Quarter, FY, Landing & /compliance
  const gst = computeGstSummary(apInvoices, arInvoices);
  const outputGst = gst.outputGst;
  const inputGst = gst.eligibleItc;
  const netGstPayable = gst.netGstPayable;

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
    eligibleItc: gst.eligibleItc,
    heldItc: gst.heldItc,
    blockedItc: gst.blockedItc,
    totalItc: gst.totalItc,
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
      i.status === "Draft" ? 0 : getArOverdueDays(i),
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
  bucket:
    | "eligible"
    | "blocked-gstin"
    | "blocked-17-5"
    | "hold-missing-2b"
    | "hold-variance"
    | "hold-no-po";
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
      if (inv.category === "Utilities" && inv.taxableAmount < 10000) {
        return {
          invoice: inv,
          itcAmount,
          bucket: "blocked-17-5",
          reason: "Blocked u/s 17(5) — mixed/non-business utility ITC excluded",
          daysSinceIssue,
          rule37Risk,
        };
      }
      if (inv.invoiceNo === "FSH-CRM-118") {
        return {
          invoice: inv,
          itcAmount,
          bucket: "hold-missing-2b",
          reason: "Missing in GSTR-2B — awaiting supplier GSTR-1 upload",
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
    .filter((r) => r.bucket === "blocked-gstin" || r.bucket === "blocked-17-5")
    .reduce((s, r) => s + r.itcAmount, 0);
  const heldItc = rows
    .filter(
      (r) =>
        r.bucket === "hold-no-po" ||
        r.bucket === "hold-variance" ||
        r.bucket === "hold-missing-2b"
    )
    .reduce((s, r) => s + r.itcAmount, 0);

  return { rows, totalItc, eligibleItc, blockedItc, heldItc };
}

export interface TdsRow {
  invoice: ApInvoice;
  section: string;
  ratePct: number;
  tdsAmount: number;
  netPayable: number;
  runNo?: string;
  runStatus?: PaymentRun["status"];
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

function sectionForCategory(category: ApCategory): string {
  switch (category) {
    case "Rent":
      return "194I(b)";
    case "Logistics":
      return "194C";
    case "Professional Services":
      return "194J";
    case "Software":
      return "194J (tech)";
    case "Raw Material":
      return "194Q/194C";
    case "Utilities":
      return "194C";
  }
}

export function computeTdsRegister(
  invoices: ApInvoice[],
  paymentRuns: PaymentRun[] = []
) {
  // Build lookup of latest payment-run TDS decision per invoiceId (paymentRuns is newest-first)
  const runTdsMap = new Map<
    string,
    { runNo: string; status: PaymentRun["status"]; ratePct: number; tdsAmount: number; netAmount: number }
  >();
  for (const run of paymentRuns) {
    for (const item of run.items) {
      if (!runTdsMap.has(item.invoiceId)) {
        runTdsMap.set(item.invoiceId, {
          runNo: run.runNo,
          status: run.status,
          ratePct: item.tdsRatePct,
          tdsAmount: item.tdsAmount,
          netAmount: item.netAmount,
        });
      }
    }
  }

  const rows: TdsRow[] = invoices
    .filter((i) => i.status !== "Rejected")
    .map((inv) => {
      const fromRun = runTdsMap.get(inv.id);
      if (fromRun) {
        const applied = fromRun.ratePct > 0 && fromRun.tdsAmount > 0;
        return {
          invoice: inv,
          section: applied ? sectionForCategory(inv.category) : "No TDS (run)",
          ratePct: fromRun.ratePct,
          tdsAmount: fromRun.tdsAmount,
          netPayable: inv.totalAmount - fromRun.tdsAmount,
          runNo: fromRun.runNo,
          runStatus: fromRun.status,
          note: `Applied in ${fromRun.runNo} (${fromRun.status})`,
        };
      }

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
    "Run ID",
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
      r.runNo ?? "",
      r.note,
    ]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

/* ---------- V2: Vendor & Customer 360 Derivation ---------- */

export function slugifyParty(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function panFromGstin(gstin: string): string {
  const clean = gstin.trim().toUpperCase();
  if (!validateGstin(clean)) return "Not available";
  return clean.slice(2, 12);
}

export interface VendorSummary {
  id: string;
  name: string;
  email: string;
  gstin: string;
  pan: string;
  gstinValid: boolean;
  paymentTerms: string;
  invoiceCount: number;
  totalBilled: number;
  totalPaid: number;
  outstanding: number;
  avgPaymentDays: number | null;
  overdueCount: number;
  unmatchedCount: number;
  riskLabel: "GSTIN valid" | "Missing GSTIN" | "Has variance" | "Overdue bills";
  riskTone: "success" | "warning" | "danger" | "neutral";
  invoices: ApInvoice[];
}

export function deriveVendors(apInvoices: ApInvoice[]): VendorSummary[] {
  const map = new Map<string, ApInvoice[]>();
  for (const inv of apInvoices) {
    const key = inv.vendor.trim();
    const list = map.get(key) ?? [];
    list.push(inv);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .map(([name, invoices]) => {
      const gstin = invoices.find((i) => i.gstin.trim())?.gstin ?? "";
      const email = invoices.find((i) => i.vendorEmail.trim())?.vendorEmail ?? "";
      const gstinValid = Boolean(gstin) && validateGstin(gstin);
      const active = invoices.filter((i) => i.status !== "Rejected");
      const totalBilled = active.reduce((s, i) => s + i.totalAmount, 0);
      const totalPaid = active
        .filter((i) => i.status === "Paid")
        .reduce(
          (s, i) =>
            s +
            (i.payments.length > 0
              ? i.payments.reduce((ps, p) => ps + p.amount, 0)
              : i.totalAmount),
          0
        );
      const outstanding = Math.max(0, totalBilled - totalPaid);
      const paidWithDates = active.filter((i) => i.status === "Paid" && i.paidDate && i.issueDate);
      const avgPaymentDays = paidWithDates.length
        ? Math.round(
            paidWithDates.reduce(
              (s, i) => s + Math.max(0, daysBetween(i.issueDate, i.paidDate!)),
              0
            ) / paidWithDates.length
          )
        : null;
      const overdueCount = active.filter((i) => i.status === "Overdue").length;
      const varianceCount = active.filter(
        (i) => getPoMatchMeta(i).status === "variance"
      ).length;
      const unmatchedCount = active.filter(
        (i) => getPoMatchMeta(i).status === "unmatched"
      ).length;

      let riskLabel: VendorSummary["riskLabel"] = gstinValid ? "GSTIN valid" : "Missing GSTIN";
      let riskTone: VendorSummary["riskTone"] = gstinValid ? "success" : "warning";
      if (overdueCount > 0) {
        riskLabel = "Overdue bills";
        riskTone = "danger";
      } else if (varianceCount > 0) {
        riskLabel = "Has variance";
        riskTone = "warning";
      }

      return {
        id: slugifyParty(name),
        name,
        email,
        gstin,
        pan: panFromGstin(gstin),
        gstinValid,
        paymentTerms: "Net 30",
        invoiceCount: invoices.length,
        totalBilled,
        totalPaid,
        outstanding,
        avgPaymentDays,
        overdueCount,
        unmatchedCount,
        riskLabel,
        riskTone,
        invoices,
      };
    })
    .sort((a, b) => b.outstanding - a.outstanding);
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  gstin: string;
  pan: string;
  gstinValid: boolean;
  paymentTerms: string;
  invoiceCount: number;
  totalBilled: number;
  totalPaid: number;
  outstanding: number;
  avgPaymentDays: number | null;
  maxDaysOverdue: number;
  riskLabel: "Pays late" | "Current" | "GSTIN valid";
  riskTone: "danger" | "warning" | "success";
  invoices: ArInvoice[];
}

export function deriveCustomers(arInvoices: ArInvoice[]): CustomerSummary[] {
  const map = new Map<string, ArInvoice[]>();
  for (const inv of arInvoices) {
    const key = inv.customer.trim();
    const list = map.get(key) ?? [];
    list.push(inv);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .map(([name, invoices]) => {
      const gstin = invoices.find((i) => i.gstin.trim())?.gstin ?? "";
      const email = invoices.find((i) => i.customerEmail.trim())?.customerEmail ?? "";
      const phone = invoices.find((i) => i.customerPhone.trim())?.customerPhone ?? "";
      const gstinValid = Boolean(gstin) && validateGstin(gstin);
      const active = invoices.filter((i) => i.status !== "Draft");
      const totalBilled = active.reduce((s, i) => s + i.totalAmount, 0);
      const totalPaid = active.reduce((s, i) => s + i.paidAmount, 0);
      const outstanding = Math.max(0, totalBilled - totalPaid);
      const maxDaysOverdue = Math.max(
        0,
        ...active.filter((i) => i.status !== "Paid").map((i) => getArOverdueDays(i))
      );
      const paidWithDates = invoices.filter((i) => i.payments.length > 0 && i.issueDate);
      const avgPaymentDays = paidWithDates.length
        ? Math.round(
            paidWithDates.reduce(
              (s, i) =>
                s + Math.max(0, daysBetween(i.issueDate, i.payments[0].date)),
              0
            ) / paidWithDates.length
          )
        : null;

      let riskLabel: CustomerSummary["riskLabel"] = gstinValid ? "GSTIN valid" : "Current";
      let riskTone: CustomerSummary["riskTone"] = "success";
      if (maxDaysOverdue > 30) {
        riskLabel = "Pays late";
        riskTone = "danger";
      } else if (maxDaysOverdue > 0) {
        riskLabel = "Pays late";
        riskTone = "warning";
      }

      return {
        id: slugifyParty(name),
        name,
        email,
        phone,
        gstin,
        pan: panFromGstin(gstin),
        gstinValid,
        paymentTerms: "Net 15",
        invoiceCount: invoices.length,
        totalBilled,
        totalPaid,
        outstanding,
        avgPaymentDays,
        maxDaysOverdue,
        riskLabel,
        riskTone,
        invoices,
      };
    })
    .sort((a, b) => b.outstanding - a.outstanding);
}

/* ---------- V2: 13-Week Rolling Cashflow Forecast ---------- */

export interface ForecastWeekPoint {
  weekIndex: number;
  label: string;
  dateLabel: string;
  inflow: number;
  outflow: number;
  net: number;
  closingCash: number;
}

export function computeCashflowForecast(
  state: {
    apInvoices: ApInvoice[];
    arInvoices: ArInvoice[];
    reconMatches: ReconMatch[];
    expenses: ExpenseClaim[];
    misSeries: MonthlyMisPoint[];
    settings: Pick<FinanceSettings, "baseCashBalance" | "cashAlertThreshold">;
  },
  collectionDelayDays = 0,
  paymentDelayDays = 0
) {
  const metrics = computeDashboardMetrics(state);
  const openingCash = metrics.cashPosition;
  const lastMis = state.misSeries[state.misSeries.length - 1];
  const recurringInflow = Math.round(((lastMis?.inflow ?? 2400000) * 0.55) / 4.33);
  const recurringOutflow = Math.round(((lastMis?.outflow ?? 1800000) * 0.65) / 4.33);

  const startDay = utcDayNumber(getTodayIso());
  const points: ForecastWeekPoint[] = [];
  let running = openingCash;
  let lowestCashBalance = openingCash;
  let lowestCashWeek = "Wk 1";

  // Pre-compute deterministic integer day buckets once so slider resets reproduce exact baseline
  const arBuckets = state.arInvoices
    .filter((ar) => ar.status !== "Paid" && ar.status !== "Draft")
    .map((ar) => {
      const dueDay = utcDayNumber(ar.dueDate);
      const baseDay = Number.isNaN(dueDay) || dueDay < startDay ? startDay + 7 : dueDay;
      return {
        amount: Math.max(0, Math.round(ar.totalAmount - ar.paidAmount)),
        shiftedDay: baseDay + Math.round(collectionDelayDays),
      };
    });

  const apBuckets = state.apInvoices
    .filter((ap) => ap.status !== "Paid" && ap.status !== "Rejected")
    .map((ap) => {
      const refDate = ap.scheduledDate || ap.dueDate || getTodayIso();
      const dueDay = utcDayNumber(refDate);
      const baseDay = Number.isNaN(dueDay) || dueDay < startDay ? startDay + 2 : dueDay;
      return {
        amount: Math.round(ap.totalAmount),
        shiftedDay: baseDay + Math.round(paymentDelayDays),
      };
    });

  const pendingExpTotal = Math.round(
    state.expenses
      .filter((e) => e.status === "Pending Approval" || e.status === "Approved")
      .reduce((s, e) => s + e.amount, 0)
  );

  for (let w = 0; w < 13; w++) {
    const wkStartDay = startDay + w * 7;
    const wkEndDay = wkStartDay + 7;
    const d = new Date(wkStartDay * 86400000);
    const dateLabel = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });

    let inflow = recurringInflow;
    let outflow = recurringOutflow;

    for (const ar of arBuckets) {
      if (ar.shiftedDay >= wkStartDay && ar.shiftedDay < wkEndDay) {
        inflow += ar.amount;
      }
    }

    for (const ap of apBuckets) {
      if (ap.shiftedDay >= wkStartDay && ap.shiftedDay < wkEndDay) {
        outflow += ap.amount;
      }
    }

    if (w === 1) {
      outflow += pendingExpTotal;
    }

    const net = Math.round(inflow - outflow);
    running = Math.round(running + net);
    const label = `Wk ${w + 1}`;
    if (w === 0 || running < lowestCashBalance) {
      lowestCashBalance = running;
      lowestCashWeek = `${label} (${dateLabel})`;
    }

    points.push({
      weekIndex: w + 1,
      label,
      dateLabel,
      inflow: Math.round(inflow),
      outflow: Math.round(outflow),
      net,
      closingCash: running,
    });
  }

  const belowThreshold = lowestCashBalance < state.settings.cashAlertThreshold;
  return {
    openingCash,
    points,
    lowestCashBalance,
    lowestCashWeek,
    belowThreshold,
    threshold: state.settings.cashAlertThreshold,
  };
}

/* ---------- V2: Real 3-Way Match Helper (PO + GRN + Invoice) ---------- */

export function resolveThreeWayFromStore(
  inv: ApInvoice,
  purchaseOrders: PurchaseOrder[],
  grns: GoodsReceivedNote[]
) {
  const po = inv.poNumber.trim()
    ? purchaseOrders.find(
        (p) => p.poNumber.toLowerCase() === inv.poNumber.trim().toLowerCase()
      ) ?? null
    : null;
  const grn = inv.grnNumber?.trim()
    ? grns.find(
        (g) => g.grnNumber.toLowerCase() === inv.grnNumber!.trim().toLowerCase()
      ) ?? null
    : po
    ? grns.find((g) => g.poId === po.id) ?? null
    : null;

  return { po, grn };
}

/* ---------- V2: Smart Alerts Center ---------- */

export interface SmartAlert {
  id: string;
  severity: "danger" | "warning" | "info";
  title: string;
  detail: string;
  href: string;
  category: "AR" | "AP" | "GST" | "Cashflow" | "Approvals";
}

export function hoursWaiting(iso?: string): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  const ref = new Date(DEMO_NOW_ISO).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.round((ref - t) / 3600000));
}

export function computeSmartAlerts(
  state: Pick<
    FinanceStateData,
    | "apInvoices"
    | "arInvoices"
    | "reconMatches"
    | "expenses"
    | "complianceFilings"
    | "itcMismatches"
    | "misSeries"
    | "settings"
  >
): SmartAlert[] {
  const alerts: SmartAlert[] = [];

  // Overdue AR > 30 days (exclude Draft)
  for (const ar of state.arInvoices) {
    const overdue = getArOverdueDays(ar);
    if (ar.status !== "Paid" && ar.status !== "Draft" && overdue > 30) {
      alerts.push({
        id: `al-ar-${ar.id}`,
        severity: "danger",
        category: "AR",
        title: `Overdue AR (>30d): ${ar.customer}`,
        detail: `${ar.invoiceNo} · ${formatINR(ar.totalAmount - ar.paidAmount)} (${overdue}d overdue)`,
        href: `/customers/${slugifyParty(ar.customer)}`,
      });
    }
  }

  // AP due tomorrow / overdue
  for (const ap of state.apInvoices) {
    if (ap.status === "Paid" || ap.status === "Rejected" || !ap.dueDate) continue;
    const d = daysBetween(DEMO_TODAY, ap.dueDate);
    if (d <= 2) {
      alerts.push({
        id: `al-ap-${ap.id}`,
        severity: d < 0 ? "danger" : "warning",
        category: "AP",
        title: d < 0 ? `Overdue payable: ${ap.vendor}` : `Payable due soon: ${ap.vendor}`,
        detail: `${ap.invoiceNo} · ${formatINR(ap.totalAmount)} · Due ${formatShortDate(ap.dueDate)}`,
        href: `/invoices/${ap.id}`,
      });
    }
  }

  // GST / Compliance due within 3 days or overdue
  for (const f of state.complianceFilings) {
    if (f.status === "Filed") continue;
    const d = daysBetween(DEMO_TODAY, f.dueDate);
    if (f.status === "Overdue" || d <= 3) {
      alerts.push({
        id: `al-gst-${f.id}`,
        severity: f.status === "Overdue" || d < 0 ? "danger" : "warning",
        category: "GST",
        title: `${f.returnType} ${f.status === "Overdue" ? "overdue" : `due in ${d}d`}`,
        detail: `${f.period} · Due ${formatShortDate(f.dueDate)}`,
        href: "/reports?tab=compliance",
      });
    }
  }

  // Open ITC mismatches
  const openItc = state.itcMismatches.filter((m) => m.status === "Open");
  if (openItc.length > 0) {
    const diff = openItc.reduce((s, m) => s + m.diffAmount, 0);
    alerts.push({
      id: `al-itc-open-${openItc.length}`,
      severity: "warning",
      category: "GST",
      title: `${openItc.length} open ITC mismatch${openItc.length === 1 ? "" : "es"}`,
      detail: `${formatINR(diff)} at risk in GSTR-2B reconciliation`,
      href: "/reports?tab=compliance",
    });
  }

  // Cash forecast below threshold
  const fc = computeCashflowForecast(state, 0, 0);
  if (fc.belowThreshold) {
    alerts.push({
      id: `al-cash-threshold`,
      severity: "danger",
      category: "Cashflow",
      title: `Cash forecast drops below ${formatINR(fc.threshold)}`,
      detail: `Lowest projected: ${formatINR(fc.lowestCashBalance)} in ${fc.lowestCashWeek}`,
      href: "/reports",
    });
  }

  // Approvals waiting > 48h
  const staleAp = state.apInvoices.filter(
    (i) =>
      (i.status === "Pending Approval" || i.status === "Captured") &&
      hoursWaiting(i.submittedAt) > 48
  );
  const staleExp = state.expenses.filter(
    (e) => e.status === "Pending Approval" && hoursWaiting(e.submittedAt) > 48
  );
  if (staleAp.length + staleExp.length > 0) {
    alerts.push({
      id: `al-sla-${staleAp.length}-${staleExp.length}`,
      severity: "warning",
      category: "Approvals",
      title: `${staleAp.length + staleExp.length} approvals waiting >48h`,
      detail: `${staleAp.length} AP bills · ${staleExp.length} expense claims past SLA`,
      href: "/approvals",
    });
  }

  return alerts;
}

/* ---------- V2: CSV Builders for Payment Run, Compliance & Activity ---------- */

export function buildPaymentRunCsv(run: PaymentRun): string {
  const headers = [
    "Run No",
    "Value Date",
    "Payment Mode",
    "Beneficiary Vendor",
    "Invoice No",
    "GSTIN",
    "Gross Amount (INR)",
    "TDS %",
    "TDS Amount (INR)",
    "Net Payable (INR)",
    "Status",
  ];
  const rows = run.items.map((it) =>
    [
      run.runNo,
      run.date,
      it.method,
      it.vendor,
      it.invoiceNo,
      it.gstin,
      it.grossAmount,
      it.tdsRatePct,
      it.tdsAmount,
      it.netAmount,
      run.status,
    ]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export function buildComplianceCsv(
  filings: ComplianceFiling[],
  mismatches: ItcMismatch[],
  tdsRows: TdsRow[]
): string {
  const lines = [
    "Compliance Filings",
    "Return,Period,Due Date,Status,Reference",
    ...filings.map((f) =>
      [f.returnType, f.period, f.dueDate, f.status, f.reference ?? ""]
        .map(csvEscape)
        .join(",")
    ),
    "",
    "ITC Mismatches",
    "Vendor,Invoice No,GSTIN,Reason,Diff (INR),Status",
    ...mismatches.map((m) =>
      [m.vendor, m.invoiceNo, m.gstin, m.reason, m.diffAmount, m.status]
        .map(csvEscape)
        .join(",")
    ),
    "",
    "TDS Register",
    buildTdsCsv(tdsRows),
  ];
  return lines.join("\n");
}

export function buildActivityCsv(activities: ActivityEvent[]): string {
  const headers = ["Timestamp", "Module", "Actor", "Title", "Description", "Link"];
  const rows = activities.map((a) =>
    [a.timestamp, a.module, a.actor ?? "Demo User", a.title, a.description, a.href ?? ""]
      .map(csvEscape)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

/* ---------- V3: Anomaly / Fraud Auto-Detection ---------- */

export function detectDynamicRiskFlags(
  apInvoices: ApInvoice[],
  expenses: ExpenseClaim[],
  existingFlags: RiskFlag[]
): RiskFlag[] {
  const existingIds = new Set(existingFlags.map((f) => f.id));
  const derived: RiskFlag[] = [];

  // Duplicate invoice check (same vendor + taxable amount + issueDate)
  const seen = new Map<string, ApInvoice>();
  for (const inv of apInvoices) {
    const key = `${inv.vendor.trim().toLowerCase()}|${Math.round(inv.taxableAmount)}|${inv.issueDate}`;
    const prev = seen.get(key);
    if (prev) {
      const id = `rf-dup-${prev.id}-${inv.id}`;
      if (!existingIds.has(id)) {
        derived.push({
          id,
          type: "duplicate-invoice",
          severity: "high",
          title: `Possible duplicate bill — ${inv.vendor}`,
          detail: `${inv.invoiceNo} matches ${prev.invoiceNo} (same vendor, ${formatINR(inv.taxableAmount)} taxable, ${inv.issueDate}).`,
          entityHref: `/invoices/${inv.id}`,
          status: "Open",
          createdAt: DEMO_NOW_ISO,
        });
      }
    } else {
      seen.set(key, inv);
    }
  }

  // Flag missing-GSTIN large bills (> ₹25,000)
  for (const inv of apInvoices) {
    if (!inv.gstin.trim() && inv.totalAmount >= 25000) {
      const id = `rf-nogstin-${inv.id}`;
      if (!existingIds.has(id)) {
        derived.push({
          id,
          type: "unusual-vendor",
          severity: "medium",
          title: `Unverified vendor (no GSTIN) — ${inv.vendor}`,
          detail: `${inv.invoiceNo} (${formatINR(inv.totalAmount)}) submitted without GSTIN; ITC blocked until verified.`,
          entityHref: `/invoices/${inv.id}`,
          status: "Open",
          createdAt: inv.submittedAt || DEMO_NOW_ISO,
        });
      }
    }
  }

  // Flag duplicate expense receipts (same employee + amount)
  const expSeen = new Map<string, ExpenseClaim>();
  for (const exp of expenses) {
    const key = `${exp.employee.trim().toLowerCase()}|${Math.round(exp.amount)}`;
    const prev = expSeen.get(key);
    if (prev && prev.id !== exp.id) {
      const id = `rf-expdup-${prev.id}-${exp.id}`;
      if (!existingIds.has(id)) {
        derived.push({
          id,
          type: "duplicate-receipt",
          severity: "medium",
          title: `Potential duplicate expense — ${exp.employee}`,
          detail: `Two claims for ${formatINR(exp.amount)} (${prev.category} & ${exp.category}).`,
          entityHref: "/expenses",
          status: "Open",
          createdAt: exp.submittedAt || DEMO_NOW_ISO,
        });
      }
    } else {
      expSeen.set(key, exp);
    }
  }

  return [...derived, ...existingFlags];
}

/* ---------- V3: Customer Payment Behaviour Score ---------- */

export function computeCustomerScore(invoices: ArInvoice[]): {
  score: number;
  label: "Reliable" | "Watch" | "High Risk";
  tone: "success" | "warning" | "danger";
} {
  if (invoices.length === 0) return { score: 85, label: "Reliable", tone: "success" };
  let score = 95;
  const maxOverdue = Math.max(
    0,
    ...invoices
      .filter((i) => i.status !== "Paid" && i.status !== "Draft")
      .map((i) => getArOverdueDays(i))
  );
  if (maxOverdue > 60) score -= 45;
  else if (maxOverdue > 30) score -= 28;
  else if (maxOverdue > 10) score -= 14;
  else if (maxOverdue > 0) score -= 6;

  const partialCount = invoices.filter((i) => i.status === "Partially Paid").length;
  score -= partialCount * 5;
  const paidCount = invoices.filter((i) => i.status === "Paid").length;
  score += Math.min(8, paidCount * 4);

  const clamped = Math.max(15, Math.min(99, score));
  if (clamped >= 78) return { score: clamped, label: "Reliable", tone: "success" };
  if (clamped >= 55) return { score: clamped, label: "Watch", tone: "warning" };
  return { score: clamped, label: "High Risk", tone: "danger" };
}

/* ---------- V3: Deterministic Mock IRN & E-Way Bill Helpers ---------- */

export function generateMockIrn(invoiceNo: string, gstin: string): {
  irn: string;
  ackNo: string;
  date: string;
} {
  const seed = `${invoiceNo}|${gstin}|SD2026`;
  let hash = "";
  let acc = 2166136261;
  for (let round = 0; round < 8; round++) {
    for (let i = 0; i < seed.length; i++) {
      acc ^= seed.charCodeAt(i) + round * 17;
      acc = Math.imul(acc, 16777619) >>> 0;
    }
    hash += acc.toString(16).padStart(8, "0");
  }
  const ackNo = `1126${String(Math.abs(acc) % 10000000000).padStart(10, "0")}`;
  return { irn: hash.slice(0, 64), ackNo, date: getTodayIso() };
}

export function generateMockEwayBill(
  invoiceNo: string,
  distanceKm: number
): { number: string; validUntil: string } {
  let num = 0;
  for (let i = 0; i < invoiceNo.length; i++) {
    num = (num * 31 + invoiceNo.charCodeAt(i)) % 9000000000;
  }
  const days = Math.max(1, Math.ceil((distanceKm || 100) / 200));
  const todayIso = getTodayIso();
  const validMs = new Date(`${todayIso}T23:59:00`).getTime() + days * 86400000;
  return {
    number: `281${String(100000000 + (num % 899999999))}`,
    validUntil: new Date(validMs).toISOString().slice(0, 10),
  };
}

/* ---------- V3: Side-by-side GSTR-2B ITC View (incl. Sec 17(5) & Rule 37) ---------- */

export type Gstr2bLineStatus = "Matched" | "Missing in 2B" | "Blocked u/s 17(5)" | "Variance";

export interface Gstr2bSideBySideRow {
  invoice: ApInvoice;
  itcAmount: number;
  status2b: Gstr2bLineStatus;
  daysUnpaid: number;
  rule37DaysLeft: number | null;
  detail: string;
}

export function computeGstr2bSideBySide(invoices: ApInvoice[]): Gstr2bSideBySideRow[] {
  return invoices
    .filter((i) => i.status !== "Rejected")
    .map((inv) => {
      const itcAmount = inv.cgst + inv.sgst + inv.igst;
      const daysUnpaid =
        inv.status === "Paid"
          ? 0
          : inv.issueDate
          ? Math.max(0, daysBetween(inv.issueDate, DEMO_TODAY))
          : 0;
      const rule37DaysLeft =
        inv.status === "Paid" ? null : Math.max(0, 180 - daysUnpaid);

      if (!inv.gstin.trim() || !validateGstin(inv.gstin)) {
        return {
          invoice: inv,
          itcAmount,
          status2b: "Missing in 2B",
          daysUnpaid,
          rule37DaysLeft,
          detail: "GSTIN missing/invalid — supplier invoice not matched in 2B",
        };
      }
      if (inv.category === "Utilities" && inv.taxableAmount < 10000) {
        return {
          invoice: inv,
          itcAmount,
          status2b: "Blocked u/s 17(5)",
          daysUnpaid,
          rule37DaysLeft,
          detail: "Demo rule: non-business/mixed telecom flagged for 17(5) review",
        };
      }
      const poMeta = getPoMatchMeta(inv);
      if (poMeta.status === "variance") {
        return {
          invoice: inv,
          itcAmount,
          status2b: "Variance",
          daysUnpaid,
          rule37DaysLeft,
          detail: "Taxable value differs from PO/GRN rate card",
        };
      }
      if (inv.invoiceNo === "FSH-CRM-118") {
        return {
          invoice: inv,
          itcAmount,
          status2b: "Missing in 2B",
          daysUnpaid,
          rule37DaysLeft,
          detail: "Awaiting supplier GSTR-1 upload for Dec 2026",
        };
      }
      return {
        invoice: inv,
        itcAmount,
        status2b: "Matched",
        daysUnpaid,
        rule37DaysLeft,
        detail: "Matched with GSTR-2B portal line",
      };
    });
}

/* ---------- V3: Budget vs Actual + Hinglish Commentary ---------- */

export interface BudgetVarianceRow {
  category: string;
  budget: number;
  actual: number;
  variance: number;
  variancePct: number;
  commentary: string;
}

export function computeBudgetVariance(
  budgets: BudgetLine[],
  apInvoices: ApInvoice[],
  expenses: ExpenseClaim[]
): BudgetVarianceRow[] {
  const actuals: Record<string, { total: number; count: number; topVendor: string; topAmt: number }> = {};

  for (const inv of apInvoices) {
    if (inv.status === "Rejected") continue;
    const prev = actuals[inv.category] ?? { total: 0, count: 0, topVendor: "", topAmt: 0 };
    actuals[inv.category] = {
      total: prev.total + inv.totalAmount,
      count: prev.count + 1,
      topVendor: inv.totalAmount >= prev.topAmt ? inv.vendor : prev.topVendor,
      topAmt: Math.max(prev.topAmt, inv.totalAmount),
    };
  }
  for (const exp of expenses) {
    if (exp.status === "Rejected") continue;
    const prev = actuals[exp.category] ?? { total: 0, count: 0, topVendor: "", topAmt: 0 };
    actuals[exp.category] = {
      total: prev.total + exp.amount,
      count: prev.count + 1,
      topVendor: exp.amount >= prev.topAmt ? exp.employee : prev.topVendor,
      topAmt: Math.max(prev.topAmt, exp.amount),
    };
  }

  return budgets.map((b) => {
    const entry = actuals[b.category] ?? { total: 0, count: 0, topVendor: "", topAmt: 0 };
    const variance = entry.total - b.budgetAmount;
    const variancePct = b.budgetAmount > 0 ? Math.round((variance / b.budgetAmount) * 100) : 0;

    let commentary = `${b.category} budget ke andar hai (${Math.abs(variancePct)}% bacha).`;
    if (variance > 0) {
      commentary = `${b.category} kharcha budget se ${variancePct}% zyada (+${formatINR(variance)}), wajah: ${entry.count} bill${entry.count === 1 ? "" : "s"}${entry.topVendor ? ` (bada: ${entry.topVendor})` : ""}.`;
    } else if (entry.total === 0) {
      commentary = `${b.category} mein abhi koi kharcha book nahi hua hai.`;
    }
    return {
      category: b.category,
      budget: b.budgetAmount,
      actual: entry.total,
      variance,
      variancePct,
      commentary,
    };
  });
}

/* ---------- V3: Sample CSV Import Parser ---------- */

export const SAMPLE_IMPORT_CSV = `vendor,invoiceNo,gstin,category,taxableAmount,gstRate,dueDate,poNumber,grnNumber,description
Vertex Cloud Systems,VCS-26-881,27AABCV1234K1Z5,Software,54000,18,2027-01-20,,,Monthly analytics hosting (no PO)
Apex Freight Movers,AFM-26-304,29AAACA8821M1Z2,Logistics,28000,18,2027-01-18,PO-26-412,GRN-884,Express corridor dispatch`;

export interface ParsedCsvBill {
  vendor: string;
  invoiceNo: string;
  gstin: string;
  category: ApCategory;
  taxableAmount: number;
  gstRate: number;
  dueDate: string;
  poNumber: string;
  grnNumber: string;
  description: string;
  valid: boolean;
  issue?: string;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseImportCsv(raw: string): ParsedCsvBill[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const col = (name: string) => header.indexOf(name.toLowerCase());

  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const get = (name: string) => {
      const idx = col(name);
      return idx >= 0 ? (cells[idx] ?? "").trim() : "";
    };
    const vendor = get("vendor");
    const invoiceNo = get("invoiceno") || get("invoice no");
    const rawCat = get("category");
    const category: ApCategory = AP_CATEGORIES.includes(rawCat as ApCategory)
      ? (rawCat as ApCategory)
      : "Professional Services";
    const taxableAmount = Number(get("taxableamount") || get("amount") || 0);
    const gstRate = Number(get("gstrate") || 18);
    const valid = Boolean(vendor && invoiceNo && Number.isFinite(taxableAmount) && taxableAmount > 0);
    return {
      vendor,
      invoiceNo,
      gstin: get("gstin").toUpperCase(),
      category,
      taxableAmount,
      gstRate: [0, 5, 12, 18, 28].includes(gstRate) ? gstRate : 18,
      dueDate: get("duedate"),
      poNumber: get("ponumber"),
      grnNumber: get("grnnumber"),
      description: get("description"),
      valid,
      issue: valid ? undefined : "Requires vendor, invoiceNo & positive taxableAmount",
    };
  });
}

export function buildMisCsv(
  period: MisPeriod,
  summary: ReturnType<typeof computeMisSummary>,
  companyName: string
): string {
  const lines = [
    `Company,${csvEscape(companyName)}`,
    `Period,${csvEscape(period.toUpperCase())}`,
    `Generated,${getTodayIso()}`,
    "",
    "P&L Summary,Amount (INR)",
    `Revenue,${summary.revenue}`,
    `COGS,${summary.cogs}`,
    `Gross Profit,${summary.grossProfit}`,
    `Operating Expenses,${summary.opex}`,
    `Net Profit,${summary.netProfit}`,
    `Net Margin %,${summary.marginPct.toFixed(1)}%`,
    "",
    "GST Summary (Single Source of Truth),Amount (INR)",
    `Output GST,${summary.outputGst}`,
    `Eligible ITC,${summary.eligibleItc}`,
    `Held ITC,${summary.heldItc}`,
    `Blocked ITC,${summary.blockedItc}`,
    `Net GST Payable (Output - Eligible ITC),${summary.netGstPayable}`,
    "",
    "Month,Revenue,COGS,Opex,Inflow,Outflow",
    ...summary.sliced.map((p) =>
      [p.month, p.revenue, p.cogs, p.opex, p.inflow, p.outflow].join(",")
    ),
  ];
  return lines.join("\n");
}
