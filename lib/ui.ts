import { ApStatus, ArStatus, ExpenseStatus, ReconStatus } from "./types";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "forest"
  | "amber"
  | "teal"
  | "clay"
  | "success"
  | "warning"
  | "danger";

export function apStatusTone(status: ApStatus): BadgeTone {
  switch (status) {
    case "Paid":
      return "success";
    case "Approved":
      return "teal";
    case "Scheduled":
      return "forest";
    case "Captured":
      return "amber";
    case "Pending Approval":
      return "warning";
    case "Overdue":
      return "clay";
    case "Rejected":
      return "danger";
  }
}

export function arStatusTone(status: ArStatus): BadgeTone {
  switch (status) {
    case "Draft":
      return "neutral";
    case "Paid":
      return "success";
    case "Sent":
      return "accent";
    case "Partially Paid":
      return "warning";
    case "Overdue":
      return "clay";
  }
}

export function expenseStatusTone(status: ExpenseStatus): BadgeTone {
  switch (status) {
    case "Approved":
      return "teal";
    case "Reimbursed":
      return "success";
    case "Pending Approval":
      return "warning";
    case "Rejected":
      return "clay";
  }
}

export function reconStatusTone(status: ReconStatus): BadgeTone {
  switch (status) {
    case "auto-matched":
      return "success";
    case "accepted":
      return "teal";
    case "suggested":
      return "warning";
    case "unmatched":
    case "rejected":
      return "clay";
  }
}
