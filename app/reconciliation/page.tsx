"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { ReconPanel } from "@/components/organisms/ReconPanel";

export default function ReconciliationPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Bank Reconciliation"
        title="Auto-match bank lines to"
        italicAccent="your books."
        description="Inspect auto-matched pairs, accept or reject suggested TDS/rounding matches, close unmatched bank entries, and re-run auto-match live."
      />
      <ReconPanel />
    </AppShell>
  );
}
