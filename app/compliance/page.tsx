"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { ComplianceHub } from "@/components/organisms/ComplianceHub";

export default function CompliancePage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="GST & TDS Compliance"
        title="GSTR-2B ITC, TDS &"
        italicAccent="Tally XML."
        description="Check ITC eligibility directly from live payables, preview section 194C/194I/194J TDS deductions, spot missing GSTINs, and export TallyPrime-ready purchase vouchers."
      />
      <ComplianceHub />
    </AppShell>
  );
}
