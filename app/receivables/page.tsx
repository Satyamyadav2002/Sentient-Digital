"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { ReceivablesTable } from "@/components/organisms/ReceivablesTable";

export default function ReceivablesPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Accounts Receivable (AR)"
        title="Collections &"
        italicAccent="aging control."
        description="Track customer invoices across aging buckets, draft polite Email/WhatsApp reminders, record partial receipts, and issue GST-compliant bills."
      />
      <ReceivablesTable />
    </AppShell>
  );
}
