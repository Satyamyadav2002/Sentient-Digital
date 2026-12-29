"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { PayablesTable } from "@/components/organisms/PayablesTable";

export default function PayablesPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Accounts Payable (AP)"
        title="Vendor invoices &"
        italicAccent="approvals."
        description="Capture vendor bills with simulated AI extraction, validate GSTIN & PO matches, bulk approve, schedule payouts, or export CSV."
      />
      <PayablesTable />
    </AppShell>
  );
}
