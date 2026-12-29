"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: "ghost" | "secondary" | "danger";
  size?: "sm" | "md";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    { className, label, variant = "ghost", size = "md", children, type = "button", ...props },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center rounded-control transition-all duration-150 active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none",
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        variant === "ghost" && "text-muted hover:text-ink hover:bg-surface-subtle",
        variant === "secondary" &&
          "bg-surface text-ink-secondary border border-hairline hover:bg-surface-hover shadow-xs",
        variant === "danger" &&
          "text-danger hover:bg-danger-soft border border-transparent",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
);

IconButton.displayName = "IconButton";
