import React from "react";
import { cn } from "@/lib/cn";
import { formatINR, formatINRCompact } from "@/lib/format";

export interface AmountProps {
  value: number;
  compact?: boolean;
  decimals?: boolean;
  signed?: boolean;
  className?: string;
}

export function Amount({
  value,
  compact = false,
  decimals = false,
  signed = false,
  className,
}: AmountProps) {
  const prefix = signed && value > 0 ? "+" : "";
  const formatted = compact
    ? formatINRCompact(value)
    : formatINR(value, decimals);
  return (
    <span className={cn("tabular-nums whitespace-nowrap", className)}>
      {prefix}
      {formatted}
    </span>
  );
}
