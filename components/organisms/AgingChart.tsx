"use client";

import React from "react";
import { useFinanceStore } from "@/lib/store";
import { AgingBucketSummary, computeApAging, computeArAging } from "@/lib/finance";
import { ChartCard } from "@/components/molecules/ChartCard";
import { AgingBar } from "@/components/molecules/AgingBar";
import { Divider } from "@/components/atoms/Divider";

const segColor = ["bg-success", "bg-accent", "bg-warning", "bg-danger"];

function StackedBar({ buckets }: { buckets: AgingBucketSummary[] }) {
  const total = buckets.reduce((s, b) => s + b.amount, 0) || 1;
  return (
    <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-pill bg-surface-subtle gap-0.5">
      {buckets.map((b, i) => {
        const pct = (b.amount / total) * 100;
        if (pct <= 0) return null;
        return (
          <div
            key={b.key}
            title={`${b.label}: ${Math.round(pct)}%`}
            className={`${segColor[i]} transition-all duration-500 first:rounded-l-pill last:rounded-r-pill`}
            style={{ width: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}

export function AgingChart() {
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);

  const apBuckets = computeApAging(apInvoices);
  const arBuckets = computeArAging(arInvoices);

  return (
    <ChartCard
      title="AP / AR aging"
      subtitle="Risk distribution across open receivables & bills"
    >
      <div className="space-y-5">
        <div>
          <StackedBar buckets={arBuckets} />
          <AgingBar title="Receivables (AR)" buckets={arBuckets} />
        </div>
        <Divider />
        <div>
          <StackedBar buckets={apBuckets} />
          <AgingBar title="Payables (AP)" buckets={apBuckets} />
        </div>
      </div>
    </ChartCard>
  );
}
