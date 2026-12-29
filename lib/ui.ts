import { ApStatus, ArStatus, ExpenseStatus, ReconStatus } from "./types";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "violet"
  | "cyan"
  | "teal"
  | "rose"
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
      return "violet";
    case "Captured":
      return "cyan";
    case "Pending Approval":
      return "warning";
    case "Overdue":
      return "rose";
    case "Rejected":
      return "danger";
  }
}

export function arStatusTone(status: ArStatus): BadgeTone {
  switch (status) {
    case "Paid":
      return "success";
    case "Sent":
      return "accent";
    case "Partially Paid":
      return "warning";
    case "Overdue":
      return "rose";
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
      return "rose";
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
      return "rose";
  }
}
