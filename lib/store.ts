"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  AccrualEntry,
  ActivityEvent,
  ApCategory,
  ApInvoice,
  ArInvoice,
  BudgetLine,
  ExpenseCategory,
  ExpenseClaim,
  FinanceSettings,
  FinanceStateData,
  GoodsReceivedNote,
  GrnLineItem,
  PaymentRun,
  PaymentRunItem,
  PoLineItem,
  PoStatus,
  PurchaseOrder,
  ToastMessage,
  WhatsAppMessage,
} from "./types";
import { createInitialSeedState } from "./seed";
import {
  calculateGst,
  EXPENSE_POLICY_LIMITS,
  findDuplicateApInvoice,
  generateMockEwayBill,
  generateMockIrn,
  getApprovalLevel,
  getTodayIso,
  runAutoMatchSimulation,
  runInvoiceValidation,
} from "./finance";
import { formatINR, formatShortDate } from "./format";

export const STORAGE_KEY = "sd-finance-demo-v1";

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface FinanceStore extends FinanceStateData {
  toasts: ToastMessage[];
  globalSearch: string;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  setGlobalSearch: (q: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;

  // AP actions
  addApInvoice: (input: {
    invoiceNo: string;
    vendor: string;
    vendorEmail: string;
    gstin: string;
    category: ApCategory;
    taxableAmount: number;
    gstRate: number;
    issueDate: string;
    dueDate: string;
    poNumber: string;
    grnNumber?: string;
    poMatched: boolean;
    source?: "manual" | "ai-capture";
    confidence: number | null;
    lineDescription: string;
  }) => ApInvoice | null;
  approveApInvoice: (id: string, note?: string) => void;
  bulkApproveAp: (ids: string[]) => void;
  rejectApInvoice: (id: string, reason?: string) => void;
  scheduleApInvoice: (id: string, scheduledDate: string) => void;
  markApPaid: (id: string, method?: "NEFT" | "RTGS" | "IMPS" | "UPI") => void;
  attachPoGrn: (
    id: string,
    poNumber: string,
    grnNumber: string,
    matched: boolean
  ) => void;

  // AR actions
  addArInvoice: (input: {
    customer: string;
    customerEmail: string;
    customerPhone: string;
    gstin: string;
    description: string;
    taxableAmount: number;
    gstRate: number;
    dueDate: string;
    status?: "Draft" | "Sent";
  }) => ArInvoice;
  issueDraftArInvoice: (id: string) => void;
  sendArReminder: (id: string, channel: "Email" | "WhatsApp") => void;
  recordArPayment: (
    id: string,
    amount: number,
    method?: "NEFT" | "RTGS" | "IMPS" | "UPI"
  ) => void;

  // Recon actions
  acceptReconMatch: (matchId: string) => void;
  rejectReconMatch: (matchId: string) => void;
  createBookEntryForUnmatched: (bankLineId: string, category?: string) => void;
  runAutoMatch: () => { matched: number; suggested: number; unmatched: number };

  // Expense actions
  addExpenseClaim: (input: {
    employee: string;
    role: string;
    department: string;
    category: ExpenseCategory;
    description: string;
    amount: number;
    receiptAttached: boolean;
    date: string;
  }) => ExpenseClaim;
  approveExpense: (id: string, comment?: string) => void;
  bulkApproveExpenses: (ids: string[]) => void;
  rejectExpense: (id: string, comment?: string) => void;
  reimburseExpense: (id: string) => void;

  // Settings & V2 actions
  updateSettings: (patch: Partial<FinanceSettings>) => void;
  resetDemoData: () => void;

  // PO & GRN
  createPurchaseOrder: (input: {
    vendor: string;
    vendorEmail: string;
    gstin: string;
    expectedDate: string;
    gstRate: number;
    items: Omit<PoLineItem, "id">[];
    notes?: string;
  }) => PurchaseOrder;
  updatePoStatus: (id: string, status: PoStatus) => void;
  recordGrn: (input: {
    poId: string;
    receivedBy: string;
    items: GrnLineItem[];
    note?: string;
  }) => GoodsReceivedNote | null;

  // Payment Runs
  createPaymentRun: (
    invoiceIds: string[],
    tdsRateByInvoice: Record<string, number>
  ) => PaymentRun | null;
  approvePaymentRun: (id: string) => void;
  rejectPaymentRun: (id: string) => void;
  markPaymentRunPaid: (id: string) => void;

  // Compliance
  requestItcCorrection: (id: string) => void;
  markFilingFiled: (id: string) => void;

  // Alerts
  markAlertRead: (id: string) => void;
  markAllAlertsRead: (ids: string[]) => void;

  // V3 actions
  setRiskFlagStatus: (
    id: string,
    status: "Confirmed Risk" | "Dismissed",
    meta?: { title: string; detail: string; entityHref: string; type: "duplicate-invoice" | "bank-change" | "round-amount" | "duplicate-receipt" | "unusual-vendor"; severity: "high" | "medium" }
  ) => void;
  proposeAccrual: (input: { vendor: string; category: ApCategory; description: string; amount: number }) => AccrualEntry;
  setAccrualStatus: (id: string, status: "Approved" | "Rejected") => void;
  toggleCloseTask: (taskId: string) => void;
  generateEInvoice: (arId: string) => void;
  generateEwayBill: (arId: string, transporter: string, vehicleNo: string, distanceKm: number) => void;
  setPromiseToPay: (arId: string, date: string, note: string) => void;
  togglePauseCollections: (customerName: string) => void;
  updateBudget: (category: string, budgetAmount: number) => void;
  addWhatsappMessage: (msg: Omit<WhatsAppMessage, "id" | "timestamp">) => void;
}

const seed = createInitialSeedState();

export const useFinanceStore = create<FinanceStore>()(
  persist(
    (set, get) => ({
      ...seed,
      toasts: [],
      globalSearch: "",
      hydrated: false,

      setHydrated: (v) => set({ hydrated: v }),
      setGlobalSearch: (q) => set({ globalSearch: q }),

      pushToast: (toast) => {
        const id = uid("toast");
        set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
        if (typeof window !== "undefined") {
          window.setTimeout(() => {
            get().dismissToast(id);
          }, 4200);
        }
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      addApInvoice: (input) => {
        const state = get();
        const duplicate = findDuplicateApInvoice(state.apInvoices, {
          vendor: input.vendor,
          invoiceNo: input.invoiceNo,
          taxableAmount: input.taxableAmount,
          issueDate: input.issueDate,
        });
        if (duplicate) {
          const ts = nowIso();
          const flagId = `rf-dup-blocked-${duplicate.match.id}-${input.invoiceNo
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "")}`;
          const newFlag = {
            id: flagId,
            type: "duplicate-invoice" as const,
            severity: "high" as const,
            title: `Blocked duplicate bill — ${input.vendor.trim()}`,
            detail: `${duplicate.reason}. Attempted re-entry blocked before posting to Payables.`,
            entityHref: `/invoices/${duplicate.match.id}`,
            status: "Open" as const,
            createdAt: ts,
          };
          set((s) => ({
            riskFlags: [
              newFlag,
              ...s.riskFlags.filter((f) => f.id !== flagId),
            ],
            activities: [
              {
                id: uid("act"),
                timestamp: ts,
                actor: "Duplicate Guard",
                title: `Duplicate invoice blocked — ${input.vendor.trim()}`,
                description: `${duplicate.reason} · Risk flag created`,
                module: "Risk",
                tone: "danger",
                href: "/risk",
              },
              ...s.activities.slice(0, 199),
            ],
            lastUpdated: ts,
          }));
          get().pushToast({
            title: "Duplicate invoice blocked",
            description: `${duplicate.reason}. A Risk Watch flag has been created.`,
            tone: "danger",
          });
          return null;
        }

        const gst = calculateGst(input.taxableAmount, input.gstRate);
        const approvalLevel = getApprovalLevel(gst.totalAmount, state.settings);
        const existingNos = state.apInvoices.map((i) => i.invoiceNo);
        const cleanGstin = input.gstin.trim().toUpperCase();
        const cleanEmail = input.vendorEmail.trim();
        const cleanPo = input.poNumber.trim();
        const cleanGrn = input.grnNumber?.trim() || "";
        const cleanDesc = input.lineDescription.trim();
        const hasPo = cleanPo.length > 0;
        const hasGrn = cleanGrn.length > 0;
        const canThreeWay = hasPo && hasGrn;
        const effectivePoMatched = canThreeWay ? input.poMatched : false;
        const source = input.source ?? (input.confidence !== null ? "ai-capture" : "manual");
        const confidence = source === "ai-capture" ? input.confidence : null;

        const validationChecks = runInvoiceValidation({
          invoiceNo: input.invoiceNo,
          gstin: cleanGstin,
          taxableAmount: input.taxableAmount,
          cgst: gst.cgst,
          sgst: gst.sgst,
          igst: gst.igst,
          totalAmount: gst.totalAmount,
          issueDate: input.issueDate,
          dueDate: input.dueDate,
          existingInvoiceNos: existingNos,
        });
        const allValid = validationChecks.every((c) => c.passed);
        const autoApprove =
          state.settings.autoApproveSmallInvoices &&
          approvalLevel === "Auto" &&
          allValid &&
          canThreeWay &&
          effectivePoMatched;

        const id = `ap-${Math.floor(200 + Math.random() * 799)}`;
        const matchSummary = !hasPo
          ? "No PO / Unmatched"
          : !hasGrn
          ? `PO ${cleanPo} linked (no GRN recorded)`
          : effectivePoMatched
          ? `3-way matched (${cleanPo} · ${cleanGrn})`
          : `3-way match variance (${cleanPo} · ${cleanGrn})`;

        const invoice: ApInvoice = {
          id,
          invoiceNo: input.invoiceNo.trim(),
          vendor: input.vendor.trim(),
          vendorEmail: cleanEmail,
          gstin: cleanGstin,
          issueDate: input.issueDate,
          dueDate: input.dueDate,
          category: input.category,
          taxableAmount: input.taxableAmount,
          cgst: gst.cgst,
          sgst: gst.sgst,
          igst: gst.igst,
          totalAmount: gst.totalAmount,
          gstRate: input.gstRate,
          poNumber: cleanPo,
          grnNumber: hasGrn ? cleanGrn : undefined,
          poMatched: effectivePoMatched,
          status: autoApprove ? "Approved" : "Pending Approval",
          approvalLevel,
          source,
          confidence,
          submittedAt: nowIso(),
          lineItems: cleanDesc
            ? [
                {
                  id: uid("li"),
                  description: cleanDesc,
                  poQty: hasPo ? 1 : null,
                  grnQty: hasGrn ? 1 : null,
                  invQty: 1,
                  poRate: hasPo ? input.taxableAmount : null,
                  invRate: input.taxableAmount,
                  status: canThreeWay
                    ? effectivePoMatched
                      ? "matched"
                      : "mismatch"
                    : "unverified",
                  note:
                    canThreeWay && !effectivePoMatched
                      ? "PO variance detected during 3-way check"
                      : undefined,
                },
              ]
            : [],
          validationChecks,
          payments: [],
          fieldConfidence:
            source === "ai-capture" && confidence !== null
              ? {
                  vendor: Math.min(99, confidence + 1),
                  gstin: validationChecks[0].passed ? 98 : 78,
                  invoiceNo: confidence,
                  taxableAmount: Math.max(82, confidence - 1),
                  dueDate: Math.max(80, confidence - 3),
                  poNumber: effectivePoMatched ? 96 : 81,
                }
              : null,
          timeline: [
            {
              id: uid("tl"),
              timestamp: nowIso(),
              actor: source === "ai-capture" ? "AI Capture Engine" : "Payables Desk",
              action:
                source === "ai-capture"
                  ? "Extracted vendor invoice"
                  : "Invoice added manually",
              detail:
                source === "ai-capture" && confidence !== null
                  ? `${confidence}% confidence · ${matchSummary}`
                  : `${matchSummary} · ${
                      allValid ? "Checks passed" : "Check validation warnings"
                    }`,
              tone:
                allValid && (!hasPo ? false : true) && (!canThreeWay || effectivePoMatched)
                  ? "accent"
                  : "warning",
            },
            {
              id: uid("tl"),
              timestamp: nowIso(),
              actor: "Approval Router",
              action: autoApprove
                ? "Auto-approved under policy threshold"
                : `Routed to ${approvalLevel}`,
              detail: !hasPo
                ? "Manual review required — no PO attached"
                : !hasGrn
                ? "3-way match pending GRN"
                : undefined,
              tone: autoApprove ? "success" : "warning",
            },
          ],
        };

        const activity: ActivityEvent = {
          id: uid("act"),
          timestamp: nowIso(),
          title: `${
            source === "ai-capture" ? "Vendor invoice captured" : "Vendor invoice added"
          } — ${input.vendor.trim()}`,
          description: `${input.invoiceNo.trim()} · ${formatINR(gst.totalAmount)} (${
            autoApprove ? "Auto-approved" : approvalLevel
          })`,
          module: "AP",
          tone: autoApprove ? "success" : "accent",
          href: `/invoices/${id}`,
        };

        set((s) => ({
          apInvoices: [invoice, ...s.apInvoices],
          activities: [activity, ...s.activities.slice(0, 199)],
          lastUpdated: nowIso(),
        }));

        get().pushToast({
          title: autoApprove
            ? "Invoice added & auto-approved"
            : source === "ai-capture"
            ? "Invoice captured"
            : "Invoice added",
          description: `${input.vendor.trim()} · ${formatINR(gst.totalAmount)} · ${
            !hasPo ? "No PO / Unmatched" : matchSummary
          }`,
          tone: autoApprove ? "success" : "info",
        });

        return invoice;
      },

      approveApInvoice: (id, note) => {
        const inv = get().apInvoices.find((i) => i.id === id);
        if (!inv) return;
        const activity: ActivityEvent = {
          id: uid("act"),
          timestamp: nowIso(),
          title: `Approved payable — ${inv.vendor}`,
          description: `${inv.invoiceNo} · ${formatINR(inv.totalAmount)}`,
          module: "AP",
          tone: "success",
          href: `/invoices/${id}`,
        };
        set((s) => ({
          apInvoices: s.apInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "Approved",
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Approved invoice",
                      detail: note,
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [activity, ...s.activities.slice(0, 199)],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Invoice approved",
          description: `${inv.vendor} (${formatINR(inv.totalAmount)})`,
          tone: "success",
        });
      },

      bulkApproveAp: (ids) => {
        if (!ids.length) return;
        const eligible = get().apInvoices.filter(
          (i) =>
            ids.includes(i.id) &&
            (i.status === "Pending Approval" ||
              i.status === "Captured" ||
              i.status === "Overdue")
        );
        if (!eligible.length) return;
        const idSet = new Set(eligible.map((e) => e.id));
        const total = eligible.reduce((s, e) => s + e.totalAmount, 0);
        set((s) => ({
          apInvoices: s.apInvoices.map((i) =>
            idSet.has(i.id)
              ? {
                  ...i,
                  status: "Approved",
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Approved via bulk action",
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Bulk approved ${eligible.length} invoices`,
              description: `Total value ${formatINR(total)} ready for payout`,
              module: "AP",
              tone: "success",
              href: "/payables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${eligible.length} invoices approved`,
          description: `Combined value ${formatINR(total)}`,
          tone: "success",
        });
      },

      rejectApInvoice: (id, reason) => {
        const inv = get().apInvoices.find((i) => i.id === id);
        if (!inv) return;
        set((s) => ({
          apInvoices: s.apInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "Rejected",
                  rejectReason: reason || "Disputed / held by reviewer",
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Rejected invoice",
                      detail: reason || "Returned to vendor for clarification",
                      tone: "danger",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Rejected payable — ${inv.vendor}`,
              description: reason || `${inv.invoiceNo} returned to vendor`,
              module: "AP",
              tone: "danger",
              href: `/invoices/${id}`,
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Invoice rejected",
          description: `${inv.invoiceNo} moved to Rejected`,
          tone: "danger",
        });
      },

      scheduleApInvoice: (id, scheduledDate) => {
        const inv = get().apInvoices.find((i) => i.id === id);
        if (!inv) return;
        set((s) => ({
          apInvoices: s.apInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "Scheduled",
                  scheduledDate,
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Treasury Desk",
                      action: `Scheduled payment for ${formatShortDate(scheduledDate)}`,
                      tone: "accent",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Payment scheduled — ${inv.vendor}`,
              description: `${formatINR(inv.totalAmount)} queued for ${formatShortDate(scheduledDate)}`,
              module: "AP",
              tone: "accent",
              href: `/invoices/${id}`,
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Payment scheduled",
          description: `${inv.vendor} on ${formatShortDate(scheduledDate)}`,
          tone: "info",
        });
      },

      markApPaid: (id, method = "NEFT") => {
        const inv = get().apInvoices.find((i) => i.id === id);
        if (!inv || inv.status === "Paid") return;
        const ref = `UTR26${Math.floor(100000000 + Math.random() * 899999999)}`;
        set((s) => ({
          apInvoices: s.apInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "Paid",
                  paidDate: getTodayIso(),
                  payments: [
                    ...i.payments,
                    {
                      id: uid("pay"),
                      date: getTodayIso(),
                      amount: i.totalAmount,
                      method,
                      reference: ref,
                    },
                  ],
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Treasury Desk",
                      action: `Paid via ${method} (${ref})`,
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Paid vendor — ${inv.vendor}`,
              description: `${formatINR(inv.totalAmount)} via ${method} · ${ref}`,
              module: "AP",
              tone: "success",
              href: `/invoices/${id}`,
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Marked as paid",
          description: `${formatINR(inv.totalAmount)} settled via ${method}`,
          tone: "success",
        });
      },

      attachPoGrn: (id, poNumber, grnNumber, matched) => {
        const inv = get().apInvoices.find((i) => i.id === id);
        if (!inv) return;
        const cleanPo = poNumber.trim();
        const cleanGrn = grnNumber.trim();
        const canThreeWay = Boolean(cleanPo && cleanGrn);
        const effectiveMatched = canThreeWay ? matched : false;

        set((s) => ({
          apInvoices: s.apInvoices.map((i) => {
            if (i.id !== id) return i;
            const nextLineItems = i.lineItems.map((li) => ({
              ...li,
              poQty: cleanPo ? li.invQty : null,
              grnQty: cleanGrn ? li.invQty : null,
              poRate: cleanPo ? li.invRate : null,
              status: canThreeWay
                ? effectiveMatched
                  ? ("matched" as const)
                  : ("mismatch" as const)
                : ("unverified" as const),
              note:
                canThreeWay && !effectiveMatched
                  ? "Marked as variance during manual PO/GRN link"
                  : undefined,
            }));
            return {
              ...i,
              poNumber: cleanPo,
              grnNumber: cleanGrn || undefined,
              poMatched: effectiveMatched,
              lineItems: nextLineItems,
              timeline: [
                ...i.timeline,
                {
                  id: uid("tl"),
                  timestamp: nowIso(),
                  actor: "Payables Desk",
                  action: canThreeWay
                    ? `Linked ${cleanPo} & ${cleanGrn} (${effectiveMatched ? "Matched" : "Variance"})`
                    : cleanPo
                    ? `Linked PO ${cleanPo} (Pending GRN)`
                    : "Cleared PO / GRN reference",
                  tone: canThreeWay
                    ? effectiveMatched
                      ? "success"
                      : "warning"
                    : "neutral",
                },
              ],
            };
          }),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `PO/GRN updated — ${inv.vendor}`,
              description: canThreeWay
                ? `${cleanPo} · ${cleanGrn} (${effectiveMatched ? "3-way matched" : "Variance"})`
                : cleanPo
                ? `PO ${cleanPo} linked — awaiting GRN`
                : "No PO / Unmatched",
              module: "AP",
              tone: effectiveMatched ? "success" : "warning",
              href: `/invoices/${id}`,
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: canThreeWay ? "PO & GRN linked" : "Reference updated",
          description: canThreeWay
            ? `3-way match ${effectiveMatched ? "verified" : "flagged as variance"}`
            : cleanPo
            ? "Add GRN to run 3-way match"
            : "Set back to No PO / Unmatched",
          tone: effectiveMatched ? "success" : "info",
        });
      },

      addArInvoice: (input) => {
        const state = get();
        const nextNum = 171 + state.arInvoices.length;
        const invoiceNo = `SD/26-27/${nextNum}`;
        const id = `ar-${nextNum}`;
        const gst = calculateGst(input.taxableAmount, input.gstRate);
        const arStatus = input.status ?? "Sent";
        const invoice: ArInvoice = {
          id,
          invoiceNo,
          customer: input.customer,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          gstin: input.gstin.toUpperCase(),
          issueDate: getTodayIso(),
          dueDate: input.dueDate,
          description: input.description,
          taxableAmount: input.taxableAmount,
          cgst: gst.cgst,
          sgst: gst.sgst,
          totalAmount: gst.totalAmount,
          paidAmount: 0,
          gstRate: input.gstRate,
          daysOverdue: 0,
          status: arStatus,
          payments: [],
          timeline: [
            {
              id: uid("tl"),
              timestamp: nowIso(),
              actor: arStatus === "Draft" ? "WhatsApp Desk" : "Billing Engine",
              action:
                arStatus === "Draft"
                  ? `Drafted ${invoiceNo} (excluded from totals until issued)`
                  : `Created & sent ${invoiceNo}`,
              detail: `GST ${input.gstRate}% applied · Due ${formatShortDate(input.dueDate)}`,
              tone: arStatus === "Draft" ? "neutral" : "accent",
            },
          ],
        };
        set((s) => ({
          arInvoices: [invoice, ...s.arInvoices],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title:
                arStatus === "Draft"
                  ? `Draft customer invoice saved — ${input.customer}`
                  : `Customer invoice created — ${input.customer}`,
              description: `${invoiceNo} · ${formatINR(gst.totalAmount)}${
                arStatus === "Draft" ? " (Draft — excluded from AR/GST totals)" : ""
              }`,
              module: "AR",
              tone: arStatus === "Draft" ? "neutral" : "accent",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title:
            arStatus === "Draft"
              ? `Draft ${invoiceNo} saved`
              : `Invoice ${invoiceNo} created`,
          description:
            arStatus === "Draft"
              ? `${input.customer} · Excluded from totals until issued`
              : `${input.customer} · ${formatINR(gst.totalAmount)}`,
          tone: arStatus === "Draft" ? "info" : "success",
        });
        return invoice;
      },

      issueDraftArInvoice: (id) => {
        const inv = get().arInvoices.find((i) => i.id === id);
        if (!inv || inv.status !== "Draft") return;
        const ts = nowIso();
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "Sent",
                  issueDate: getTodayIso(),
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: ts,
                      actor: "Billing Engine",
                      action: `Issued draft invoice ${i.invoiceNo}`,
                      detail: "Now included in Receivables, Aging & Output GST",
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: ts,
              actor: "Billing Engine",
              title: `Issued customer invoice — ${inv.customer}`,
              description: `${inv.invoiceNo} · ${formatINR(inv.totalAmount)} added to AR & GST`,
              module: "AR",
              tone: "success",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: ts,
        }));
        get().pushToast({
          title: `Invoice ${inv.invoiceNo} issued`,
          description: `${inv.customer} · Now counted in Receivables & Output GST`,
          tone: "success",
        });
      },

      sendArReminder: (id, channel) => {
        const inv = get().arInvoices.find((i) => i.id === id);
        if (!inv) return;
        const ts = nowIso();
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  lastReminderSent: ts,
                  lastReminderChannel: channel,
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: ts,
                      actor: "Collections Agent",
                      action: `${channel} reminder sent`,
                      detail: `To ${channel === "Email" ? i.customerEmail : i.customerPhone}`,
                      tone: "warning",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: ts,
              title: `${channel} reminder sent — ${inv.customer}`,
              description: `${inv.invoiceNo} · Balance ${formatINR(inv.totalAmount - inv.paidAmount)}`,
              module: "AR",
              tone: "accent",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: ts,
        }));
        get().pushToast({
          title: `${channel} reminder sent`,
          description: `Sent to ${inv.customer} (simulated)`,
          tone: "success",
        });
      },

      recordArPayment: (id, amount, method = "NEFT") => {
        const inv = get().arInvoices.find((i) => i.id === id);
        if (!inv || amount <= 0) return;
        const newPaid = Math.min(inv.totalAmount, inv.paidAmount + Math.round(amount));
        const isFullyPaid = newPaid >= inv.totalAmount;
        const ref = `${method}26${Math.floor(100000000 + Math.random() * 899999999)}`;
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  paidAmount: newPaid,
                  status: isFullyPaid ? "Paid" : "Partially Paid",
                  daysOverdue: isFullyPaid ? 0 : i.daysOverdue,
                  payments: [
                    ...i.payments,
                    {
                      id: uid("cpay"),
                      date: getTodayIso(),
                      amount: Math.round(amount),
                      method,
                      reference: ref,
                    },
                  ],
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Collections Desk",
                      action: `Recorded receipt ${formatINR(amount)} (${method})`,
                      detail: ref,
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: isFullyPaid
                ? `Invoice paid — ${inv.customer}`
                : `Partial payment — ${inv.customer}`,
              description: `${formatINR(amount)} received against ${inv.invoiceNo}`,
              module: "AR",
              tone: "success",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: isFullyPaid ? "Invoice fully paid" : "Payment recorded",
          description: `${formatINR(amount)} from ${inv.customer}`,
          tone: "success",
        });
      },

      acceptReconMatch: (matchId) => {
        const match = get().reconMatches.find((m) => m.id === matchId);
        if (!match) return;
        const bank = get().bankLines.find((b) => b.id === match.bankLineId);
        set((s) => ({
          reconMatches: s.reconMatches.map((m) =>
            m.id === matchId ? { ...m, status: "accepted", confidence: Math.max(m.confidence, 95) } : m
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: "Reconciliation match accepted",
              description: bank ? `${bank.description} (${formatINR(bank.amount)})` : matchId,
              module: "Recon",
              tone: "success",
              href: "/reconciliation",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Match accepted",
          description: bank ? `${bank.description} reconciled` : undefined,
          tone: "success",
        });
      },

      rejectReconMatch: (matchId) => {
        const match = get().reconMatches.find((m) => m.id === matchId);
        if (!match) return;
        set((s) => ({
          reconMatches: s.reconMatches.map((m) =>
            m.id === matchId
              ? {
                  ...m,
                  status: "unmatched",
                  bookEntryId: null,
                  confidence: 0,
                  reason: "Suggestion rejected by reviewer — create manual entry",
                }
              : m
          ),
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Suggestion rejected",
          description: "Item moved back to unmatched queue",
          tone: "warning",
        });
      },

      createBookEntryForUnmatched: (bankLineId, category = "Bank Charges") => {
        const bank = get().bankLines.find((b) => b.id === bankLineId);
        if (!bank) return;
        const entryId = uid("br-man");
        set((s) => ({
          bookEntries: [
            {
              id: entryId,
              date: bank.date,
              party: bank.description,
              reference: bank.reference,
              category: bank.type === "credit" ? "Unidentified Receipt" : category,
              amount: bank.amount,
              type: bank.type,
            },
            ...s.bookEntries,
          ],
          reconMatches: s.reconMatches.map((m) =>
            m.bankLineId === bankLineId
              ? {
                  ...m,
                  bookEntryId: entryId,
                  confidence: 100,
                  status: "accepted",
                  reason: "Journal entry posted & reconciled manually",
                }
              : m
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: "Manual book entry created",
              description: `${bank.description} · ${formatINR(bank.amount)}`,
              module: "Recon",
              tone: "accent",
              href: "/reconciliation",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Book entry created & matched",
          description: `${formatINR(bank.amount)} reconciled`,
          tone: "success",
        });
      },

      runAutoMatch: () => {
        const state = get();
        const updated = runAutoMatchSimulation(
          state.bankLines,
          state.bookEntries,
          state.reconMatches
        );
        const matched = updated.filter(
          (m) => m.status === "auto-matched" || m.status === "accepted"
        ).length;
        const suggested = updated.filter((m) => m.status === "suggested").length;
        const unmatched = updated.filter((m) => m.status === "unmatched").length;
        set((s) => ({
          reconMatches: updated,
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: "Auto-match re-run complete",
              description: `${matched} matched · ${suggested} suggested · ${unmatched} unmatched`,
              module: "Recon",
              tone: "accent",
              href: "/reconciliation",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Auto-match complete",
          description: `${matched} matched, ${suggested} suggested, ${unmatched} open`,
          tone: "info",
        });
        return { matched, suggested, unmatched };
      },

      addExpenseClaim: (input) => {
        const state = get();
        const policyLimit = EXPENSE_POLICY_LIMITS[input.category];
        const withinPolicy = input.amount <= policyLimit && input.receiptAttached;
        const approvalLevel = getApprovalLevel(input.amount, state.settings);
        const autoApprove =
          state.settings.autoApproveSmallInvoices &&
          approvalLevel === "Auto" &&
          withinPolicy;

        const claim: ExpenseClaim = {
          id: uid("exp"),
          ...input,
          policyLimit,
          withinPolicy,
          status: autoApprove ? "Approved" : "Pending Approval",
          approvalLevel,
          submittedAt: nowIso(),
          timeline: [
            {
              id: uid("et"),
              timestamp: nowIso(),
              actor: input.employee,
              action: "Submitted expense claim",
              detail: withinPolicy
                ? "Passes policy check"
                : !input.receiptAttached
                ? "Missing receipt attachment"
                : `Exceeds ₹${policyLimit.toLocaleString("en-IN")} category limit`,
              tone: withinPolicy ? "accent" : "warning",
            },
          ],
        };

        set((s) => ({
          expenses: [claim, ...s.expenses],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Expense claim — ${input.employee}`,
              description: `${input.category} · ${formatINR(input.amount)}`,
              module: "Expenses",
              tone: withinPolicy ? "accent" : "warning",
              href: "/expenses",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: autoApprove ? "Claim auto-approved" : "Expense claim submitted",
          description: `${input.employee} · ${formatINR(input.amount)}`,
          tone: withinPolicy ? "success" : "warning",
        });
        return claim;
      },

      approveExpense: (id, comment) => {
        const claim = get().expenses.find((e) => e.id === id);
        if (!claim) return;
        set((s) => ({
          expenses: s.expenses.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: "Approved",
                  comment: comment ?? e.comment,
                  timeline: [
                    ...e.timeline,
                    {
                      id: uid("et"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Approved claim",
                      detail: comment,
                      tone: "success",
                    },
                  ],
                }
              : e
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Expense approved — ${claim.employee}`,
              description: `${formatINR(claim.amount)} · ${claim.category}`,
              module: "Expenses",
              tone: "success",
              href: "/expenses",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Expense approved",
          description: `${claim.employee} · ${formatINR(claim.amount)}`,
          tone: "success",
        });
      },

      bulkApproveExpenses: (ids) => {
        if (!ids.length) return;
        const eligible = get().expenses.filter(
          (e) => ids.includes(e.id) && e.status === "Pending Approval"
        );
        if (!eligible.length) return;
        const idSet = new Set(eligible.map((e) => e.id));
        const total = eligible.reduce((s, e) => s + e.amount, 0);
        set((s) => ({
          expenses: s.expenses.map((e) =>
            idSet.has(e.id)
              ? {
                  ...e,
                  status: "Approved",
                  timeline: [
                    ...e.timeline,
                    {
                      id: uid("et"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Approved via bulk action",
                      tone: "success",
                    },
                  ],
                }
              : e
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Finance Reviewer",
              title: `Bulk approved ${eligible.length} expense claim${eligible.length === 1 ? "" : "s"}`,
              description: `Total value ${formatINR(total)}`,
              module: "Expenses",
              tone: "success",
              href: "/approvals",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${eligible.length} expense${eligible.length === 1 ? "" : "s"} approved`,
          description: `Combined value ${formatINR(total)}`,
          tone: "success",
        });
      },

      rejectExpense: (id, comment) => {
        const claim = get().expenses.find((e) => e.id === id);
        if (!claim) return;
        set((s) => ({
          expenses: s.expenses.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: "Rejected",
                  comment: comment || "Returned for policy compliance",
                  timeline: [
                    ...e.timeline,
                    {
                      id: uid("et"),
                      timestamp: nowIso(),
                      actor: "Finance Reviewer",
                      action: "Rejected claim",
                      detail: comment,
                      tone: "danger",
                    },
                  ],
                }
              : e
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Expense rejected — ${claim.employee}`,
              description: comment || `${claim.category} policy exception`,
              module: "Expenses",
              tone: "danger",
              href: "/expenses",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Expense rejected",
          description: `${claim.employee}'s claim returned`,
          tone: "danger",
        });
      },

      reimburseExpense: (id) => {
        const claim = get().expenses.find((e) => e.id === id);
        if (!claim) return;
        set((s) => ({
          expenses: s.expenses.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: "Reimbursed",
                  timeline: [
                    ...e.timeline,
                    {
                      id: uid("et"),
                      timestamp: nowIso(),
                      actor: "Payroll Desk",
                      action: "Reimbursed to employee bank account",
                      tone: "success",
                    },
                  ],
                }
              : e
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              title: `Expense reimbursed — ${claim.employee}`,
              description: `${formatINR(claim.amount)} transferred`,
              module: "Expenses",
              tone: "success",
              href: "/expenses",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Reimbursed",
          description: `${formatINR(claim.amount)} credited to ${claim.employee}`,
          tone: "success",
        });
      },

      updateSettings: (patch) => {
        set((s) => {
          const nextSettings = { ...s.settings, ...patch };
          // Recompute approval level for pending items when thresholds change
          const updatedAp = s.apInvoices.map((inv) =>
            inv.status === "Pending Approval" || inv.status === "Captured"
              ? {
                  ...inv,
                  approvalLevel: getApprovalLevel(inv.totalAmount, nextSettings),
                }
              : inv
          );
          const updatedExp = s.expenses.map((exp) =>
            exp.status === "Pending Approval"
              ? {
                  ...exp,
                  approvalLevel: getApprovalLevel(exp.amount, nextSettings),
                }
              : exp
          );
          return {
            settings: nextSettings,
            apInvoices: updatedAp,
            expenses: updatedExp,
            activities: [
              {
                id: uid("act"),
                timestamp: nowIso(),
                title: "Workspace settings updated",
                description: `Thresholds & preferences saved for ${nextSettings.companyName}`,
                module: "Settings",
                tone: "accent",
                href: "/settings",
              },
              ...s.activities.slice(0, 199),
            ],
            lastUpdated: nowIso(),
          };
        });
        get().pushToast({
          title: "Settings saved",
          description: "Changes applied across workspace",
          tone: "success",
        });
      },

      resetDemoData: () => {
        const fresh = createInitialSeedState();
        const resetEvent: ActivityEvent = {
          id: uid("act"),
          timestamp: nowIso(),
          actor: "Demo User",
          title: "Demo data reset to seed",
          description: "All invoices, POs, GRNs, payment runs, alerts & settings restored",
          module: "Settings",
          tone: "neutral",
          href: "/settings",
        };
        set({
          ...fresh,
          activities: [resetEvent, ...fresh.activities].slice(0, 200),
          globalSearch: "",
          toasts: [],
        });
        get().pushToast({
          title: "Demo data restored",
          description: "All seed modules, matches, POs & alerts reset",
          tone: "info",
        });
      },

      createPurchaseOrder: (input) => {
        const state = get();
        const nextNo = 451 + state.purchaseOrders.length;
        const poNumber = `PO-26-${nextNo}`;
        const id = uid("po");
        const po: PurchaseOrder = {
          id,
          poNumber,
          vendor: input.vendor.trim(),
          vendorEmail: input.vendorEmail.trim(),
          gstin: input.gstin.trim().toUpperCase(),
          issueDate: getTodayIso(),
          expectedDate: input.expectedDate,
          gstRate: input.gstRate,
          status: "Sent",
          items: input.items.map((it) => ({ ...it, id: uid("pol") })),
          notes: input.notes?.trim() || undefined,
          createdAt: nowIso(),
        };
        const subtotal = po.items.reduce((s, i) => s + i.qty * i.rate, 0);
        const gst = calculateGst(subtotal, po.gstRate);
        set((s) => ({
          purchaseOrders: [po, ...s.purchaseOrders],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Procurement Desk",
              title: `Purchase order created — ${po.vendor}`,
              description: `${poNumber} · ${formatINR(gst.totalAmount)} (${po.items.length} items)`,
              module: "PO/GRN",
              tone: "accent",
              href: "/purchase-orders",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `PO ${poNumber} created`,
          description: `${po.vendor} · ${formatINR(gst.totalAmount)}`,
          tone: "success",
        });
        return po;
      },

      updatePoStatus: (id, status) => {
        const po = get().purchaseOrders.find((p) => p.id === id);
        if (!po) return;
        set((s) => ({
          purchaseOrders: s.purchaseOrders.map((p) =>
            p.id === id ? { ...p, status } : p
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Procurement Desk",
              title: `PO ${po.poNumber} marked ${status}`,
              description: po.vendor,
              module: "PO/GRN",
              tone: status === "Closed" ? "success" : "accent",
              href: "/purchase-orders",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${po.poNumber} updated`,
          description: `Status set to ${status}`,
          tone: "info",
        });
      },

      recordGrn: (input) => {
        const state = get();
        const po = state.purchaseOrders.find((p) => p.id === input.poId);
        if (!po) return null;
        const grnNumber = `GRN-${910 + state.grns.length}`;
        const grn: GoodsReceivedNote = {
          id: uid("grn"),
          grnNumber,
          poId: po.id,
          poNumber: po.poNumber,
          date: getTodayIso(),
          receivedBy: input.receivedBy.trim() || "Warehouse Ops",
          items: input.items,
          note: input.note?.trim() || undefined,
        };
        const allGrns = [grn, ...state.grns.filter((g) => g.poId === po.id)];
        const fullyReceived = po.items.every((line) => {
          const totalRec = allGrns.reduce(
            (sum, g) =>
              sum +
              g.items
                .filter((gi) => gi.poLineId === line.id)
                .reduce((ls, gi) => ls + gi.receivedQty, 0),
            0
          );
          return totalRec >= line.qty;
        });
        const nextStatus: PoStatus = fullyReceived ? "Received" : "Partially Received";

        set((s) => ({
          grns: [grn, ...s.grns],
          purchaseOrders: s.purchaseOrders.map((p) =>
            p.id === po.id ? { ...p, status: nextStatus } : p
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: grn.receivedBy,
              title: `GRN ${grnNumber} recorded for ${po.poNumber}`,
              description: `${po.vendor} · PO status → ${nextStatus}`,
              module: "PO/GRN",
              tone: "success",
              href: "/purchase-orders",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `GRN ${grnNumber} recorded`,
          description: `${po.poNumber} is now ${nextStatus}`,
          tone: "success",
        });
        return grn;
      },

      createPaymentRun: (invoiceIds, tdsRateByInvoice) => {
        const state = get();
        const selected = state.apInvoices.filter(
          (i) =>
            invoiceIds.includes(i.id) &&
            (i.status === "Approved" || i.status === "Scheduled")
        );
        if (selected.length === 0) return null;

        const items: PaymentRunItem[] = selected.map((inv) => {
          const rate = tdsRateByInvoice[inv.id] ?? 0;
          const tdsAmount = rate > 0 ? Math.round((inv.taxableAmount * rate) / 100) : 0;
          const netAmount = Math.max(0, inv.totalAmount - tdsAmount);
          return {
            invoiceId: inv.id,
            invoiceNo: inv.invoiceNo,
            vendor: inv.vendor,
            gstin: inv.gstin,
            category: inv.category,
            grossAmount: inv.totalAmount,
            tdsRatePct: rate,
            tdsAmount,
            netAmount,
            method: netAmount >= 200000 ? "RTGS" : "NEFT",
          };
        });

        const grossTotal = items.reduce((s, i) => s + i.grossAmount, 0);
        const tdsTotal = items.reduce((s, i) => s + i.tdsAmount, 0);
        const netTotal = items.reduce((s, i) => s + i.netAmount, 0);
        const runNo = `PR-26-${String(15 + state.paymentRuns.length).padStart(3, "0")}`;

        const run: PaymentRun = {
          id: uid("pr"),
          runNo,
          date: getTodayIso(),
          createdAt: nowIso(),
          submittedAt: nowIso(),
          status: "Pending Approval",
          approvalLevel: getApprovalLevel(netTotal, state.settings),
          items,
          grossTotal,
          tdsTotal,
          netTotal,
        };

        set((s) => ({
          paymentRuns: [run, ...s.paymentRuns],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Treasury Desk",
              title: `Payment run created — ${runNo}`,
              description: `${items.length} bills · Gross ${formatINR(grossTotal)} · TDS ${formatINR(tdsTotal)} · Net ${formatINR(netTotal)}`,
              module: "Payments",
              tone: "accent",
              href: "/payables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `Payment run ${runNo} created`,
          description: `${items.length} bills queued · Net ${formatINR(netTotal)}`,
          tone: "success",
        });
        return run;
      },

      approvePaymentRun: (id) => {
        const run = get().paymentRuns.find((r) => r.id === id);
        if (!run) return;
        set((s) => ({
          paymentRuns: s.paymentRuns.map((r) =>
            r.id === id ? { ...r, status: "Draft" } : r
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Finance Reviewer",
              title: `Approved payment run ${run.runNo}`,
              description: `Ready to execute net payout ${formatINR(run.netTotal)}`,
              module: "Payments",
              tone: "success",
              href: "/payables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${run.runNo} approved`,
          description: "Ready to execute & mark paid",
          tone: "success",
        });
      },

      rejectPaymentRun: (id) => {
        const run = get().paymentRuns.find((r) => r.id === id);
        if (!run) return;
        set((s) => ({
          paymentRuns: s.paymentRuns.filter((r) => r.id !== id),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Finance Reviewer",
              title: `Cancelled payment run ${run.runNo}`,
              description: `${run.items.length} bills returned to Approved queue`,
              module: "Payments",
              tone: "warning",
              href: "/approvals",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${run.runNo} rejected`,
          description: "Invoices remain Approved in payables",
          tone: "warning",
        });
      },

      markPaymentRunPaid: (id) => {
        const run = get().paymentRuns.find((r) => r.id === id);
        if (!run || run.status === "Paid") return;
        const paidAt = nowIso();
        const itemMap = new Map(run.items.map((it) => [it.invoiceId, it]));

        const newBankLines = run.items.map((it) => ({
          id: uid("bk-pr"),
          date: getTodayIso(),
          description: `${it.method} DR ${it.vendor.toUpperCase()} (${run.runNo})`,
          reference: `${run.runNo}-${it.invoiceNo}`,
          amount: it.netAmount,
          type: "debit" as const,
        }));
        const newMatches = newBankLines.map((bk) => ({
          id: `recon-${bk.id}`,
          bankLineId: bk.id,
          bookEntryId: null,
          confidence: 0,
          status: "unmatched" as const,
          reason: `Expected bank debit from ${run.runNo} — reconcile statement`,
        }));

        set((s) => ({
          paymentRuns: s.paymentRuns.map((r) =>
            r.id === id ? { ...r, status: "Paid", paidAt } : r
          ),
          apInvoices: s.apInvoices.map((inv) => {
            const it = itemMap.get(inv.id);
            if (!it) return inv;
            return {
              ...inv,
              status: "Paid",
              paidDate: getTodayIso(),
              payments: [
                ...inv.payments,
                {
                  id: uid("pay"),
                  date: getTodayIso(),
                  amount: it.netAmount,
                  method: it.method,
                  reference: `${run.runNo}-${it.invoiceNo}`,
                },
              ],
              timeline: [
                ...inv.timeline,
                {
                  id: uid("tl"),
                  timestamp: paidAt,
                  actor: "Treasury Desk",
                  action: `Paid in ${run.runNo} via ${it.method} (net ${formatINR(it.netAmount)}${it.tdsAmount > 0 ? `, TDS ${formatINR(it.tdsAmount)}` : ""})`,
                  tone: "success",
                },
              ],
            };
          }),
          bankLines: [...newBankLines, ...s.bankLines],
          reconMatches: [...newMatches, ...s.reconMatches],
          activities: [
            {
              id: uid("act"),
              timestamp: paidAt,
              actor: "Treasury Desk",
              title: `Payment run paid — ${run.runNo}`,
              description: `${run.items.length} invoices settled (net ${formatINR(run.netTotal)}) · expected lines added to Reconciliation`,
              module: "Payments",
              tone: "success",
              href: "/reconciliation",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: paidAt,
        }));
        get().pushToast({
          title: `${run.runNo} marked Paid`,
          description: `${run.items.length} bills updated & expected bank lines queued`,
          tone: "success",
        });
      },

      requestItcCorrection: (id) => {
        const mm = get().itcMismatches.find((m) => m.id === id);
        if (!mm) return;
        const ts = nowIso();
        set((s) => ({
          itcMismatches: s.itcMismatches.map((m) =>
            m.id === id
              ? { ...m, status: "Correction Requested", requestedAt: ts }
              : m
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: ts,
              actor: "Tax Compliance Desk",
              title: `ITC correction requested — ${mm.vendor}`,
              description: `${mm.invoiceNo} · ${mm.reason}`,
              module: "Compliance",
              tone: "warning",
              href: "/reports?tab=compliance",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: ts,
        }));
        get().pushToast({
          title: "Correction request logged",
          description: `Sent to ${mm.vendor} for ${mm.invoiceNo} (simulated)`,
          tone: "info",
        });
      },

      markFilingFiled: (id) => {
        const f = get().complianceFilings.find((x) => x.id === id);
        if (!f) return;
        const ref = `ARN${Math.floor(292612000000 + Math.random() * 899999)}`;
        set((s) => ({
          complianceFilings: s.complianceFilings.map((x) =>
            x.id === id ? { ...x, status: "Filed", reference: ref } : x
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Tax Compliance Desk",
              title: `Marked ${f.returnType} Filed (${f.period})`,
              description: `ARN ${ref}`,
              module: "Compliance",
              tone: "success",
              href: "/reports?tab=compliance",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `${f.returnType} marked Filed`,
          description: `${f.period} · Ref ${ref}`,
          tone: "success",
        });
      },

      markAlertRead: (id) =>
        set((s) => ({
          readAlertIds: s.readAlertIds.includes(id)
            ? s.readAlertIds
            : [...s.readAlertIds, id],
        })),

      markAllAlertsRead: (ids) =>
        set((s) => ({
          readAlertIds: Array.from(new Set([...s.readAlertIds, ...ids])),
        })),

      setRiskFlagStatus: (id, status, meta) => {
        set((s) => {
          const exists = s.riskFlags.some((f) => f.id === id);
          const nextFlags = exists
            ? s.riskFlags.map((f) => (f.id === id ? { ...f, status } : f))
            : meta
            ? [
                {
                  id,
                  ...meta,
                  status,
                  createdAt: nowIso(),
                },
                ...s.riskFlags,
              ]
            : s.riskFlags;
          return {
            riskFlags: nextFlags,
            activities: [
              {
                id: uid("act"),
                timestamp: nowIso(),
                actor: "Risk Watch",
                title: `Anomaly ${status === "Confirmed Risk" ? "confirmed" : "dismissed"}`,
                description: meta?.title || id,
                module: "Risk",
                tone: status === "Confirmed Risk" ? "danger" : "neutral",
                href: "/risk",
              },
              ...s.activities.slice(0, 199),
            ],
            lastUpdated: nowIso(),
          };
        });
        get().pushToast({
          title: status === "Confirmed Risk" ? "Confirmed as risk" : "Flag dismissed",
          tone: status === "Confirmed Risk" ? "warning" : "info",
        });
      },

      proposeAccrual: (input) => {
        const entry: AccrualEntry = {
          id: uid("acc"),
          vendor: input.vendor.trim(),
          category: input.category,
          description: input.description.trim(),
          amount: Math.round(input.amount),
          period: "Dec 2026",
          status: "Proposed",
        };
        set((s) => ({
          accruals: [entry, ...s.accruals],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Close Agent",
              title: `Accrual proposed — ${entry.vendor}`,
              description: `${formatINR(entry.amount)} · ${entry.category}`,
              module: "Close",
              tone: "accent",
              href: "/close",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Accrual proposed",
          description: `${entry.vendor} · ${formatINR(entry.amount)}`,
          tone: "info",
        });
        return entry;
      },

      setAccrualStatus: (id, status) => {
        const entry = get().accruals.find((a) => a.id === id);
        if (!entry) return;
        set((s) => ({
          accruals: s.accruals.map((a) => (a.id === id ? { ...a, status } : a)),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Controller",
              title: `Accrual ${status.toLowerCase()} — ${entry.vendor}`,
              description: `${formatINR(entry.amount)} (${entry.period})`,
              module: "Close",
              tone: status === "Approved" ? "success" : "warning",
              href: "/close",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `Accrual ${status}`,
          description: `${entry.vendor} · ${formatINR(entry.amount)}`,
          tone: status === "Approved" ? "success" : "warning",
        });
      },

      toggleCloseTask: (taskId) =>
        set((s) => ({
          closeTaskOverrides: {
            ...s.closeTaskOverrides,
            [taskId]: !s.closeTaskOverrides[taskId],
          },
          lastUpdated: nowIso(),
        })),

      generateEInvoice: (arId) => {
        const inv = get().arInvoices.find((i) => i.id === arId);
        if (!inv) return;
        const { irn, ackNo, date } = generateMockIrn(inv.invoiceNo, inv.gstin);
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === arId
              ? {
                  ...i,
                  eInvoiceIrn: irn,
                  eInvoiceAckNo: ackNo,
                  eInvoiceDate: date,
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "IRP Simulator",
                      action: `E-Invoice IRN generated (Ack ${ackNo})`,
                      tone: "success",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "IRP Simulator",
              title: `E-Invoice IRN created — ${inv.invoiceNo}`,
              description: `${inv.customer} · Ack ${ackNo}`,
              module: "AR",
              tone: "success",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "E-Invoice IRN & QR generated",
          description: `${inv.invoiceNo} · Ack ${ackNo} (simulated)`,
          tone: "success",
        });
      },

      generateEwayBill: (arId, transporter, vehicleNo, distanceKm) => {
        const inv = get().arInvoices.find((i) => i.id === arId);
        if (!inv) return;
        const { number, validUntil } = generateMockEwayBill(inv.invoiceNo, distanceKm);
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === arId
              ? {
                  ...i,
                  ewayBill: {
                    number,
                    transporter: transporter.trim() || "BlueDart Express",
                    vehicleNo: vehicleNo.trim().toUpperCase() || "KA01AB1234",
                    distanceKm,
                    validUntil,
                  },
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Dispatch Desk",
              title: `E-Way Bill drafted — ${inv.invoiceNo}`,
              description: `EWB ${number} · Valid till ${formatShortDate(validUntil)}`,
              module: "AR",
              tone: "accent",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: `E-Way Bill ${number} created`,
          description: `Valid till ${formatShortDate(validUntil)} (simulated)`,
          tone: "success",
        });
      },

      setPromiseToPay: (arId, date, note) => {
        const inv = get().arInvoices.find((i) => i.id === arId);
        if (!inv) return;
        set((s) => ({
          arInvoices: s.arInvoices.map((i) =>
            i.id === arId
              ? {
                  ...i,
                  promiseToPayDate: date,
                  promiseToPayNote: note.trim() || undefined,
                  timeline: [
                    ...i.timeline,
                    {
                      id: uid("tl"),
                      timestamp: nowIso(),
                      actor: "Collections Agent",
                      action: `Promise-to-pay logged for ${formatShortDate(date)}`,
                      detail: note.trim() || undefined,
                      tone: "accent",
                    },
                  ],
                }
              : i
          ),
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Collections Agent",
              title: `Promise-to-pay — ${inv.customer}`,
              description: `${inv.invoiceNo} promised on ${formatShortDate(date)}`,
              module: "AR",
              tone: "accent",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Promise-to-pay saved",
          description: `${inv.customer} · ${formatShortDate(date)}`,
          tone: "success",
        });
      },

      togglePauseCollections: (customerName) => {
        const currentlyPaused = get().pausedCollectionCustomers.includes(customerName);
        set((s) => ({
          pausedCollectionCustomers: currentlyPaused
            ? s.pausedCollectionCustomers.filter((c) => c !== customerName)
            : [...s.pausedCollectionCustomers, customerName],
          activities: [
            {
              id: uid("act"),
              timestamp: nowIso(),
              actor: "Collections Agent",
              title: `Auto-reminders ${currentlyPaused ? "resumed" : "paused"} — ${customerName}`,
              description: "Day 1 → Day 7 → Day 15 sequence updated",
              module: "AR",
              tone: "accent",
              href: "/receivables",
            },
            ...s.activities.slice(0, 199),
          ],
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: currentlyPaused ? "Reminders resumed" : "Reminders paused",
          description: customerName,
          tone: "info",
        });
      },

      updateBudget: (category, budgetAmount) => {
        set((s) => ({
          budgets: s.budgets.map((b) =>
            b.category === category
              ? { ...b, budgetAmount: Math.max(0, Math.round(budgetAmount)) }
              : b
          ),
          lastUpdated: nowIso(),
        }));
        get().pushToast({
          title: "Budget updated",
          description: `${category} set to ${formatINR(budgetAmount)}`,
          tone: "success",
        });
      },

      addWhatsappMessage: (msg) =>
        set((s) => ({
          whatsappMessages: [
            ...s.whatsappMessages.slice(-40),
            { ...msg, id: uid("wa"), timestamp: nowIso() },
          ],
        })),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
      partialize: (state) => ({
        apInvoices: state.apInvoices,
        arInvoices: state.arInvoices,
        bankLines: state.bankLines,
        bookEntries: state.bookEntries,
        reconMatches: state.reconMatches,
        expenses: state.expenses,
        purchaseOrders: state.purchaseOrders,
        grns: state.grns,
        paymentRuns: state.paymentRuns,
        complianceFilings: state.complianceFilings,
        itcMismatches: state.itcMismatches,
        readAlertIds: state.readAlertIds,
        riskFlags: state.riskFlags,
        accruals: state.accruals,
        closeTaskOverrides: state.closeTaskOverrides,
        pausedCollectionCustomers: state.pausedCollectionCustomers,
        budgets: state.budgets,
        whatsappMessages: state.whatsappMessages,
        misSeries: state.misSeries,
        activities: state.activities.slice(0, 200),
        settings: state.settings,
        lastUpdated: state.lastUpdated,
      }),
      merge: (persistedState, currentState) => {
        const p = (persistedState ?? {}) as Partial<FinanceStateData>;
        return {
          ...currentState,
          ...p,
          purchaseOrders: p.purchaseOrders ?? currentState.purchaseOrders,
          grns: p.grns ?? currentState.grns,
          paymentRuns: p.paymentRuns ?? currentState.paymentRuns,
          complianceFilings: p.complianceFilings ?? currentState.complianceFilings,
          itcMismatches: p.itcMismatches ?? currentState.itcMismatches,
          readAlertIds: p.readAlertIds ?? currentState.readAlertIds,
          riskFlags: p.riskFlags ?? currentState.riskFlags,
          accruals: p.accruals ?? currentState.accruals,
          closeTaskOverrides: p.closeTaskOverrides ?? currentState.closeTaskOverrides,
          pausedCollectionCustomers: p.pausedCollectionCustomers ?? currentState.pausedCollectionCustomers,
          budgets: p.budgets ?? currentState.budgets,
          whatsappMessages: p.whatsappMessages ?? currentState.whatsappMessages,
          settings: {
            ...currentState.settings,
            ...(p.settings ?? {}),
          },
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
