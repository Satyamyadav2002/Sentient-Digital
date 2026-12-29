import React from "react";
import { cn } from "@/lib/cn";

export interface ProgressBarProps {
  value: number; // 0-100
  tone?: "accent" | "amber" | "success" | "warning" | "danger";
  size?: "sm" | "md";
  className?: string;
}

const barTone = {
  accent: "bg-accent",
  amber: "bg-amber-bright",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function ProgressBar({
  value,
  tone = "accent",
  size = "md",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-pill bg-surface-subtle",
        size === "sm" ? "h-1.5" : "h-2.5",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-pill transition-all duration-500 ease-out",
          barTone[tone]
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
