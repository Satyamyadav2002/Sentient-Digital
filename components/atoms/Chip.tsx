"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  count?: number;
}

export function Chip({
  active = false,
  count,
  className,
  children,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] whitespace-nowrap",
        active
          ? "bg-ink text-white border-ink shadow-xs"
          : "bg-surface text-ink-secondary border-hairline hover:bg-surface-hover hover:border-hairline-strong",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      {count !== undefined && (
        <span
          className={cn(
            "rounded-pill px-1.5 py-0.2 text-[11px] tabular-nums",
            active ? "bg-white/20 text-white" : "bg-surface-subtle text-muted"
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
