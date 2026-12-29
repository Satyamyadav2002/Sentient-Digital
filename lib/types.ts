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

export type ArStatus = "Sent" | "Partially Paid" | "Paid" | "Overdue";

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
  comment?: string;
  timeline: TimelineEntry[];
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

export interface ActivityEvent {
  id: string;
  timestamp: string;
  title: string;
  description: string;
  module: "AP" | "AR" | "Recon" | "Expenses" | "MIS" | "Settings";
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
  misSeries: MonthlyMisPoint[];
  activities: ActivityEvent[];
  settings: FinanceSettings;
  lastUpdated: string;
}
