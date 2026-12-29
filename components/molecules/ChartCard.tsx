"use client";

import React from "react";
import { cn } from "@/lib/cn";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
}: ChartCardProps) {
  return (
    <SpotlightCard
      className={cn(
        "flex h-full flex-col rounded-card border border-hairline editorial-surface p-5 transition-shadow duration-200 hover:shadow-lift sm:p-6",
        className
      )}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold tracking-[-0.018em] text-ink">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </SpotlightCard>
  );
}
