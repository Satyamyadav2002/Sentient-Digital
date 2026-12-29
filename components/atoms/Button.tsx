"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-gradient-to-r from-accent via-forest to-accent bg-[length:180%_100%] text-white hover:bg-right shadow-accent-glow border border-forest/25",
  secondary:
    "bg-surface text-ink hover:bg-accent-soft/55 border border-hairline-strong/90 shadow-xs hover:border-accent-border",
  ghost:
    "bg-transparent text-ink-secondary hover:bg-accent-soft/70 hover:text-accent border border-transparent",
  danger:
    "bg-gradient-to-r from-danger-soft to-clay-soft text-danger-dark hover:brightness-95 border border-clay-border",
  success:
    "bg-gradient-to-r from-success-soft to-teal-soft text-success-dark hover:brightness-95 border border-success-border",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3.5 text-xs rounded-[10px] gap-1.5",
  md: "h-10 px-4 text-sm rounded-control gap-2",
  lg: "h-12 px-6 text-sm font-semibold rounded-[14px] gap-2.5",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading,
      leftIcon,
      rightIcon,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium tracking-[-0.01em] transition-all duration-150 select-none active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
);

Button.displayName = "Button";
