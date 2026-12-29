import React from "react";
import { cn } from "@/lib/cn";
import type { BadgeTone } from "@/lib/ui";

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-subtle text-ink-secondary border-hairline",
  accent: "bg-accent-soft text-accent border-accent-border",
  violet: "bg-violet-soft text-violet border-violet-border",
  cyan: "bg-cyan-soft text-teal border-cyan-border",
  teal: "bg-teal-soft text-teal border-teal-border",
  rose: "bg-rose-soft text-rose border-rose-border",
  success: "bg-success-soft text-success-dark border-success-border",
  warning: "bg-warning-soft text-warning-dark border-warning-border",
  danger: "bg-danger-soft text-danger-dark border-danger-border",
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: "bg-muted",
  accent: "bg-accent",
  violet: "bg-violet",
  cyan: "bg-cyan",
  teal: "bg-teal",
  rose: "bg-rose",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-pill", dotClasses[tone])} />}
      {children}
    </span>
  );
}
