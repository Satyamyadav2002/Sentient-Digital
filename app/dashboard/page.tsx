"use client";

import React from "react";
import Link from "next/link";
import { Plus, GitCompareArrows } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { KpiRow } from "@/components/organisms/KpiRow";
import { CashflowChart } from "@/components/organisms/CashflowChart";
import { AgingChart } from "@/components/organisms/AgingChart";
import { ApprovalQueue } from "@/components/organisms/ApprovalQueue";
import { ActivityFeed } from "@/components/organisms/ActivityFeed";
import { CashflowForecast } from "@/components/organisms/CashflowForecast";
import { Button } from "@/components/atoms/Button";
import { useFinanceStore } from "@/lib/store";

export default function DashboardPage() {
  const companyName = useFinanceStore((s) => s.settings.companyName);

  return (
    <AppShell>
      <PageHeader
        eyebrow={companyName}
        title="Month-end on"
        italicAccent="autopilot."
        description="Live KPIs, cashflow trends, AP/AR aging, approvals, and reconciliation metrics computed straight from browser state."
        actions={
          <>
            <Link href="/reconciliation">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<GitCompareArrows className="h-4 w-4" />}
              >
                Reconcile bank
              </Button>
            </Link>
            <Link href="/payables">
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                Add vendor invoice
              </Button>
            </Link>
          </>
        }
      />

      <div className="space-y-5">
        <KpiRow />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <CashflowChart />
          </div>
          <div className="xl:col-span-4">
            <AgingChart />
          </div>
        </div>

        <CashflowForecast compact />

        <div id="approvals" className="scroll-mt-24 grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <ApprovalQueue limit={6} />
          </div>
          <div className="xl:col-span-5">
            <ActivityFeed limit={7} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
