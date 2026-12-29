"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { ExpenseList } from "@/components/organisms/ExpenseList";

export default function ExpensesPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Expense Management"
        title="Employee claims &"
        italicAccent="policy checks."
        description="Review receipts, enforce category limits with inline warnings, approve or reject with reviewer comments, and reimburse claims."
      />
      <ExpenseList />
    </AppShell>
  );
}
