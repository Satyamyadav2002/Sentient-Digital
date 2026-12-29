export type ApCategory =
  | "Rent"
  | "Software"
  | "Logistics"
  | "Raw Material"
  | "Utilities"
  | "Professional Services";

export type ApStatus =
  | "Captured"
  | "Pending Approval"
  | "Approved"
  | "Scheduled"
  | "Paid"
  | "Overdue"
  | "Rejected";

export type ArStatus = "Draft" | "Sent" | "Partially Paid" | "Paid" | "Overdue";

export type ApprovalLevel = "Auto" | "Manager" | "Finance Head";

export interface MatchLineItem {
  id: string;
  description: string;
  poQty: number | null;
  grnQty: number | null;
  invQty: number;
  poRate: number | null;
  invRate: number;
  status: "matched" | "mismatch" | "unverified";
  note?: string;
}

export interface TimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail?: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: "NEFT" | "RTGS" | "IMPS" | "UPI" | "Bank Transfer";
  reference: string;
}

export interface ValidationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ApInvoice {
  id: string;
  invoiceNo: string;
  vendor: string;
  vendorEmail: string;
  gstin: string;
  issueDate: string;
  dueDate: string;
  category: ApCategory;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  gstRate: number;
  poNumber: string;
  grnNumber?: string;
  poMatched: boolean;
  status: ApStatus;
  approvalLevel: ApprovalLevel;
  source?: "manual" | "ai-capture";
  confidence: number | null;
  submittedAt?: string;
  scheduledDate?: string;
  paidDate?: string;
  rejectReason?: string;
  lineItems: MatchLineItem[];
  validationChecks: ValidationCheck[];
  timeline: TimelineEntry[];
  payments: PaymentRecord[];
  fieldConfidence: {
    vendor: number;
    gstin: number;
    invoiceNo: number;
    taxableAmount: number;
    dueDate: number;
    poNumber: number;
  } | null;
}

export interface ArInvoice {
  id: string;
  invoiceNo: string;
  customer: string;
  customerEmail: string;
  customerPhone: string;
  gstin: string;
  issueDate: string;
  dueDate: string;
  description: string;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
  paidAmount: number;
  gstRate: number;
  daysOverdue: number;
  status: ArStatus;
  lastReminderSent?: string;
  lastReminderChannel?: "Email" | "WhatsApp";
  eInvoiceIrn?: string;
  eInvoiceAckNo?: string;
  eInvoiceDate?: string;
  ewayBill?: {
    number: string;
    transporter: string;
    vehicleNo: string;
    distanceKm: number;
    validUntil: string;
  };
  promiseToPayDate?: string;
  promiseToPayNote?: string;
  timeline: TimelineEntry[];
  payments: PaymentRecord[];
}

export interface BankLine {
  id: string;
  date: string;
  description: string;
  reference: string;
  amount: number;
  type: "credit" | "debit";
}

export interface BookEntry {
  id: string;
  date: string;
  party: string;
  reference: string;
  category: string;
  amount: number;
  type: "credit" | "debit";
}

export type ReconStatus = "auto-matched" | "suggested" | "unmatched" | "accepted" | "rejected";

export interface ReconMatch {
  id: string;
  bankLineId: string;
  bookEntryId: string | null;
  confidence: number;
  status: ReconStatus;
  reason: string;
}

export type ExpenseCategory =
  | "Travel"
  | "Meals"
  | "Software"
  | "Office Supplies"
  | "Client Entertainment"
  | "Telecom";

export type ExpenseStatus =
  | "Pending Approval"
  | "Approved"
  | "Reimbursed"
  | "Rejected";

export interface ExpenseClaim {
  id: string;
  employee: string;
  role: string;
  department: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  receiptAttached: boolean;
  policyLimit: number;
  withinPolicy: boolean;
  status: ExpenseStatus;
  approvalLevel: ApprovalLevel;
  submittedAt?: string;
  comment?: string;
  timeline: TimelineEntry[];
}

export type PoStatus =
  | "Draft"
  | "Sent"
  | "Partially Received"
  | "Received"
  | "Closed";

export interface PoLineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendor: string;
  vendorEmail: string;
  gstin: string;
  issueDate: string;
  expectedDate: string;
  gstRate: number;
  status: PoStatus;
  items: PoLineItem[];
  notes?: string;
  createdAt: string;
}

export interface GrnLineItem {
  poLineId: string;
  description: string;
  receivedQty: number;
}

export interface GoodsReceivedNote {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  date: string;
  receivedBy: string;
  items: GrnLineItem[];
  note?: string;
}

export type PaymentRunStatus = "Draft" | "Pending Approval" | "Paid";

export interface PaymentRunItem {
  invoiceId: string;
  invoiceNo: string;
  vendor: string;
  gstin: string;
  category: ApCategory;
  grossAmount: number;
  tdsRatePct: number;
  tdsAmount: number;
  netAmount: number;
  method: "NEFT" | "RTGS";
}

export interface PaymentRun {
  id: string;
  runNo: string;
  date: string;
  createdAt: string;
  status: PaymentRunStatus;
  approvalLevel: ApprovalLevel;
  items: PaymentRunItem[];
  grossTotal: number;
  tdsTotal: number;
  netTotal: number;
  submittedAt?: string;
  paidAt?: string;
}

export interface ComplianceFiling {
  id: string;
  returnType: "GSTR-1" | "GSTR-2B" | "GSTR-3B" | "TDS 26Q";
  period: string;
  dueDate: string;
  status: "Filed" | "Due" | "Overdue";
  reference?: string;
}

export interface ItcMismatch {
  id: string;
  invoiceId?: string;
  vendor: string;
  invoiceNo: string;
  gstin: string;
  reason: string;
  diffAmount: number;
  status: "Open" | "Correction Requested" | "Resolved";
  requestedAt?: string;
}

/* ---------- V3 Types ---------- */

export interface RiskFlag {
  id: string;
  type: "duplicate-invoice" | "bank-change" | "round-amount" | "duplicate-receipt" | "unusual-vendor";
  severity: "high" | "medium";
  title: string;
  detail: string;
  entityHref: string;
  status: "Open" | "Confirmed Risk" | "Dismissed";
  createdAt: string;
}

export interface AccrualEntry {
  id: string;
  vendor: string;
  category: ApCategory;
  description: string;
  amount: number;
  period: string;
  status: "Proposed" | "Approved" | "Rejected";
}

export interface CloseTaskOverride {
  [taskId: string]: boolean;
}

export interface BudgetLine {
  category: string;
  budgetAmount: number;
}

export interface WhatsAppMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  timestamp: string;
  linkHref?: string;
  linkLabel?: string;
}

export interface MonthlyMisPoint {
  month: string;
  shortLabel: string;
  revenue: number;
  cogs: number;
  opex: number;
  inflow: number;
  outflow: number;
  outputGst: number;
  inputGst: number;
}

export type ActivityModule =
  | "AP"
  | "AR"
  | "PO/GRN"
  | "Payments"
  | "Recon"
  | "Expenses"
  | "Compliance"
  | "Close"
  | "Risk"
  | "WhatsApp"
  | "MIS"
  | "Settings";

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor?: string;
  title: string;
  description: string;
  module: ActivityModule;
  tone: "neutral" | "success" | "warning" | "danger" | "accent";
  href?: string;
}

export interface FinanceSettings {
  companyName: string;
  fyLabel: string;
  gstin: string;
  baseCashBalance: number;
  autoApproveThreshold: number;
  managerThreshold: number;
  autoApproveSmallInvoices: boolean;
  reminderTone: "polite" | "firm" | "friendly";
  cashAlertThreshold: number;
  delegateApprovals: boolean;
  delegateTo: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "warning" | "danger" | "info";
}

export interface FinanceStateData {
  apInvoices: ApInvoice[];
  arInvoices: ArInvoice[];
  bankLines: BankLine[];
  bookEntries: BookEntry[];
  reconMatches: ReconMatch[];
  expenses: ExpenseClaim[];
  purchaseOrders: PurchaseOrder[];
  grns: GoodsReceivedNote[];
  paymentRuns: PaymentRun[];
  complianceFilings: ComplianceFiling[];
  itcMismatches: ItcMismatch[];
  readAlertIds: string[];
  riskFlags: RiskFlag[];
  accruals: AccrualEntry[];
  closeTaskOverrides: CloseTaskOverride;
  pausedCollectionCustomers: string[];
  budgets: BudgetLine[];
  whatsappMessages: WhatsAppMessage[];
  misSeries: MonthlyMisPoint[];
  activities: ActivityEvent[];
  settings: FinanceSettings;
  lastUpdated: string;
}
