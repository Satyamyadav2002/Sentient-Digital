import {
  ActivityEvent,
  ApInvoice,
  ArInvoice,
  ComplianceFiling,
  ExpenseClaim,
  FinanceSettings,
  ItcMismatch,
  MonthlyMisPoint,
  PurchaseOrder,
  GoodsReceivedNote,
  ReconMatch,
} from "./types";
import {
  computeCashflowForecast,
  computeDashboardMetrics,
  computeGstr2bStatus,
  computeMisSummary,
  computeTdsRegister,
  slugifyParty,
} from "./finance";
import { formatINR, formatShortDate } from "./format";

export interface CopilotTableRow {
  label: string;
  value: string;
  href?: string;
}

export interface CopilotLink {
  label: string;
  href: string;
}

export interface CopilotReply {
  text: string;
  rows?: CopilotTableRow[];
  links?: CopilotLink[];
}

export const COPILOT_SUGGESTIONS = [
  "Is hafte kitna payment due hai?",
  "Sabse bada overdue customer kaun hai?",
  "GST payable kitna hai?",
  "Cash position kya hai?",
  "Pending approvals kitne hain?",
  "13-week lowest cash kab hai?",
];

export function answerCopilotQuestion(
  rawQuery: string,
  state: {
    apInvoices: ApInvoice[];
    arInvoices: ArInvoice[];
    reconMatches: ReconMatch[];
    expenses: ExpenseClaim[];
    purchaseOrders: PurchaseOrder[];
    grns: GoodsReceivedNote[];
    complianceFilings: ComplianceFiling[];
    itcMismatches: ItcMismatch[];
    misSeries: MonthlyMisPoint[];
    activities: ActivityEvent[];
    settings: FinanceSettings;
  }
): CopilotReply {
  const q = rawQuery.trim().toLowerCase();
  const metrics = computeDashboardMetrics(state);
  const misMonth = computeMisSummary(
    state.misSeries,
    state.apInvoices,
    state.arInvoices,
    state.expenses,
    "month"
  );

  // GST / ITC / TDS (checked before generic "payable" keyword so "GST payable?" routes here!)
  if (q.includes("gst") || q.includes("itc") || q.includes("tds") || q.includes("tax")) {
    const gstr = computeGstr2bStatus(state.apInvoices);
    const tds = computeTdsRegister(state.apInvoices);
    const openMismatches = state.itcMismatches.filter((m) => m.status === "Open").length;

    return {
      text: `Is month ka **Net GST Payable ${formatINR(misMonth.netGstPayable)}** hai (Output GST minus ITC). GSTR-2B aur TDS snapshot:`,
      rows: [
        { label: "Output GST (Sales / GSTR-1)", value: formatINR(misMonth.outputGst), href: "/reports" },
        { label: "Eligible Input Tax Credit (GSTR-2B)", value: formatINR(gstr.eligibleItc), href: "/compliance" },
        { label: "Blocked / Held ITC", value: formatINR(gstr.blockedItc + gstr.heldItc), href: "/compliance" },
        { label: "Indicative TDS Provision", value: formatINR(tds.totalTds), href: "/compliance" },
        { label: "Open ITC Mismatches", value: `${openMismatches} items`, href: "/reports?tab=compliance" },
      ],
      links: [
        { label: "Open Compliance Tab", href: "/reports?tab=compliance" },
        { label: "Open GST & TDS Hub", href: "/compliance" },
      ],
    };
  }

  // Due this week
  if (
    q.includes("hafte") ||
    q.includes("week") ||
    q.includes("payment due") ||
    q.includes("due hai") ||
    q.includes("payable")
  ) {
    const dueBills = state.apInvoices
      .filter((i) => i.status !== "Paid" && i.status !== "Rejected")
      .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
      .slice(0, 3);

    return {
      text: `Is hafte (next 7 days) **${formatINR(metrics.payablesDueWeek)}** payment due hai across **${metrics.payablesDueCount} open vendor bills**. Top upcoming bills:`,
      rows: dueBills.map((b) => ({
        label: `${b.vendor} (${b.invoiceNo}) · Due ${b.dueDate ? formatShortDate(b.dueDate) : "—"}`,
        value: formatINR(b.totalAmount),
        href: `/invoices/${b.id}`,
      })),
      links: [
        { label: "Open Payables", href: "/payables" },
        { label: "Create Payment Run", href: "/payables" },
      ],
    };
  }

  // Largest overdue customer
  if (
    q.includes("overdue") ||
    q.includes("customer") ||
    q.includes("bada") ||
    q.includes("receivable") ||
    q.includes("collect")
  ) {
    const overdue = state.arInvoices
      .filter((i) => i.status !== "Paid" && i.daysOverdue > 0)
      .sort(
        (a, b) =>
          b.totalAmount - b.paidAmount - (a.totalAmount - a.paidAmount)
      );

    if (overdue.length === 0) {
      return {
        text: "Badhiya news — abhi koi bhi overdue customer invoice nahi hai! Saare receivables current ya settled hain.",
        links: [{ label: "Open Receivables", href: "/receivables" }],
      };
    }

    const top = overdue[0];
    const topBal = Math.max(0, top.totalAmount - top.paidAmount);
    return {
      text: `Sabse bada overdue customer **${top.customer}** hai — **${formatINR(topBal)}** balance pending (**${top.daysOverdue} days overdue**). Total overdue AR **${formatINR(metrics.overdueAr)}** across ${overdue.length} accounts:`,
      rows: overdue.slice(0, 3).map((c) => ({
        label: `${c.customer} · ${c.daysOverdue}d overdue`,
        value: formatINR(Math.max(0, c.totalAmount - c.paidAmount)),
        href: `/customers/${slugifyParty(c.customer)}`,
      })),
      links: [
        { label: `Open ${top.customer}`, href: `/customers/${slugifyParty(top.customer)}` },
        { label: "Send Reminder", href: "/receivables" },
      ],
    };
  }

  // 13-week forecast
  if (
    q.includes("forecast") ||
    q.includes("13") ||
    q.includes("lowest") ||
    q.includes("threshold") ||
    q.includes("kab hai")
  ) {
    const fc = computeCashflowForecast(state, 0, 0);
    return {
      text: `13-week rolling forecast ke hisaab se aapka lowest projected cash **${formatINR(fc.lowestCashBalance)}** hoga (**${fc.lowestCashWeek}** mein). Alert threshold abhi **${formatINR(state.settings.cashAlertThreshold)}** set hai — ${fc.belowThreshold ? "**WARNING: threshold breach projected!**" : "filhaal safe zone mein hai."}`,
      rows: [
        { label: "Opening Cash (Live)", value: formatINR(fc.openingCash), href: "/dashboard" },
        { label: `Lowest Week (${fc.lowestCashWeek})`, value: formatINR(fc.lowestCashBalance), href: "/reports" },
        { label: "Week 13 Closing Cash", value: formatINR(fc.points[fc.points.length - 1].closingCash), href: "/reports" },
      ],
      links: [
        { label: "Open Forecast Sliders", href: "/reports" },
        { label: "Adjust Threshold", href: "/settings" },
      ],
    };
  }

  // Cash position
  if (q.includes("cash") || q.includes("balance") || q.includes("paisa") || q.includes("bank")) {
    return {
      text: `Aaj ki live **Cash Position ${formatINR(metrics.cashPosition)}** hai (AR receipts add aur paid AP + reimbursed expenses minus karke). Summary:`,
      rows: [
        { label: "Live Cash Position", value: formatINR(metrics.cashPosition), href: "/dashboard" },
        { label: "Payables Due (7d)", value: formatINR(metrics.payablesDueWeek), href: "/payables" },
        { label: "Overdue Receivables", value: formatINR(metrics.overdueAr), href: "/receivables" },
        { label: "Bank Auto-Match Rate", value: `${metrics.matchRate}% (${metrics.matchedLines}/${metrics.totalReconLines})`, href: "/reconciliation" },
      ],
      links: [
        { label: "Open Dashboard", href: "/dashboard" },
        { label: "Reconcile Bank", href: "/reconciliation" },
      ],
    };
  }

  // Approvals
  if (q.includes("approval") || q.includes("pending") || q.includes("approve") || q.includes("queue")) {
    return {
      text: `Abhi **${metrics.pendingApCount} vendor bills** aur **${metrics.pendingExpenseCount} expense claims** approval queue mein pending hain. Policy rules: ≤${formatINR(state.settings.autoApproveThreshold)} Auto · ≤${formatINR(state.settings.managerThreshold)} Manager · upar Finance Head.`,
      rows: [
        { label: "Pending AP Bills", value: `${metrics.pendingApCount} bills`, href: "/approvals" },
        { label: "Pending Expense Claims", value: `${metrics.pendingExpenseCount} claims`, href: "/expenses" },
        { label: "Delegation Mode", value: state.settings.delegateApprovals ? `On → ${state.settings.delegateTo}` : "Off", href: "/settings" },
      ],
      links: [
        { label: "Open Approvals Inbox", href: "/approvals" },
        { label: "Delegation Settings", href: "/settings" },
      ],
    };
  }

  // PO / GRN / Match
  if (q.includes("po") || q.includes("grn") || q.includes("match") || q.includes("recon")) {
    const openPos = state.purchaseOrders.filter((p) => p.status !== "Closed").length;
    return {
      text: `Live procurement aur reconciliation snapshot: **${openPos} open Purchase Orders**, **${state.grns.length} GRNs recorded**, aur **${metrics.matchRate}% HDFC bank lines** matched hain.`,
      rows: [
        { label: "Total POs", value: `${state.purchaseOrders.length}`, href: "/purchase-orders" },
        { label: "Recorded GRNs", value: `${state.grns.length}`, href: "/purchase-orders" },
        { label: "Bank Lines Matched", value: `${metrics.matchedLines}/${metrics.totalReconLines}`, href: "/reconciliation" },
      ],
      links: [
        { label: "Open Purchase Orders", href: "/purchase-orders" },
        { label: "Open Reconciliation", href: "/reconciliation" },
      ],
    };
  }

  return {
    text: "Main abhi aapke live localStorage ledger se yeh sawaal turant answer kar sakta hoon (koi external AI API nahi use hoti):",
    rows: COPILOT_SUGGESTIONS.map((s) => ({ label: s, value: "Ask →" })),
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Approvals Inbox", href: "/approvals" },
      { label: "Reports & Forecast", href: "/reports" },
    ],
  };
}
