import React from "react";
import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/format";

export interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  tone?: "accent" | "amber" | "success" | "neutral";
  className?: string;
}

const sizeMap = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
};

const toneMap = {
  accent: "bg-accent-soft text-accent border-accent-border",
  amber: "bg-amber-soft text-amber border-amber-border",
  success: "bg-success-soft text-success-dark border-success-border",
  neutral: "bg-surface-subtle text-ink-secondary border-hairline",
};

export function Avatar({
  name,
  size = "md",
  tone = "accent",
  className,
}: AvatarProps) {
  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-pill border font-semibold select-none",
        sizeMap[size],
        toneMap[tone],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
