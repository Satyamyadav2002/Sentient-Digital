import React from "react";
import { AgingBucketSummary } from "@/lib/finance";
import { Amount } from "@/components/atoms/Amount";
import { ProgressBar } from "@/components/atoms/ProgressBar";

const bucketTone = ["success", "accent", "warning", "danger"] as const;

export function AgingBar({
  title,
  buckets,
}: {
  title: string;
  buckets: AgingBucketSummary[];
}) {
  const total = buckets.reduce((s, b) => s + b.amount, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          {title}
        </span>
        <Amount
          value={buckets.reduce((s, b) => s + b.amount, 0)}
          compact
          className="text-xs font-semibold text-ink"
        />
      </div>
      <div className="space-y-2.5">
        {buckets.map((b, idx) => {
          const pct = Math.round((b.amount / total) * 100);
          return (
            <div key={b.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-secondary font-medium">
                  {b.label}{" "}
                  <span className="text-subtle font-normal">({b.count})</span>
                </span>
                <Amount value={b.amount} className="font-medium text-ink" />
              </div>
              <ProgressBar value={pct} tone={bucketTone[idx]} size="sm" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
