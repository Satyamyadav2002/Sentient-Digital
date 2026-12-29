"use client";

import React from "react";
import Link from "next/link";
import { useFinanceStore } from "@/lib/store";
import { formatRelativeTime } from "@/lib/format";
import { ChartCard } from "@/components/molecules/ChartCard";
import { Badge } from "@/components/atoms/Badge";
import { cn } from "@/lib/cn";

export function ActivityFeed({ limit = 6 }: { limit?: number }) {
  const activities = useFinanceStore((s) => s.activities);

  return (
    <ChartCard
      title="Recent activity"
      subtitle="Live audit stream across AP, AR, recon & expenses"
    >
      <ul className="relative space-y-4 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-hairline">
        {activities.slice(0, limit).map((act) => (
          <li key={act.id} className="relative flex items-start gap-3.5 pl-6">
            <span
              className={cn(
                "absolute left-0 top-1.5 h-[15px] w-[15px] rounded-pill border-[3px] border-surface shadow-xs ring-1",
                act.tone === "success" && "bg-success ring-success-border",
                act.tone === "warning" && "bg-warning ring-warning-border",
                act.tone === "danger" && "bg-danger ring-danger-border",
                act.tone === "accent" && "bg-accent ring-accent-border",
                act.tone === "neutral" && "bg-subtle ring-hairline"
              )}
            />
            <div className="min-w-0 flex-1 rounded-[12px] border border-transparent px-2.5 py-1.5 transition-colors hover:border-hairline hover:bg-canvas/70">
              <div className="flex items-center justify-between gap-2">
                {act.href ? (
                  <Link
                    href={act.href}
                    className="truncate text-[13.5px] font-medium text-ink hover:text-accent transition-colors"
                  >
                    {act.title}
                  </Link>
                ) : (
                  <p className="truncate text-[13.5px] font-medium text-ink">
                    {act.title}
                  </p>
                )}
                <Badge tone="neutral" className="shrink-0 text-[10px]">
                  {act.module}
                </Badge>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">
                {act.description}
              </p>
              <p className="mt-1 text-[10.5px] text-subtle">
                {formatRelativeTime(act.timestamp)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
