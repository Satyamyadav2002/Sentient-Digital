"use client";

import React, { Suspense } from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { MisReport } from "@/components/organisms/MisReport";
import { Skeleton } from "@/components/atoms/Skeleton";

export default function ReportsPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Financial MIS, Forecast & Compliance"
        title="Executive reporting,"
        italicAccent="always live."
        description="Switch between P&L/MIS overview, 13-week rolling cashflow forecast with what-if sliders, and TDS/GSTR compliance calendar with ITC mismatch actions."
      />
      <Suspense fallback={<Skeleton className="h-[420px] w-full rounded-card" />}>
        <MisReport />
      </Suspense>
    </AppShell>
  );
}
