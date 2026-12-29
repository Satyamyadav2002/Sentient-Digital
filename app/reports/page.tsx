"use client";

import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { MisReport } from "@/components/organisms/MisReport";

export default function ReportsPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Financial MIS & GST"
        title="Executive reporting,"
        italicAccent="always live."
        description="Switch reporting periods to recompute P&L, category spend, GST liability vs input tax credit, and download the complete MIS pack."
      />
      <MisReport />
    </AppShell>
  );
}
