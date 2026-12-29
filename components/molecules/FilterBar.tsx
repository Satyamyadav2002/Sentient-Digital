"use client";

import React from "react";
import { Chip } from "@/components/atoms/Chip";
import { cn } from "@/lib/cn";

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FilterBarProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function FilterBar({ options, value, onChange, className }: FilterBarProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none",
        className
      )}
      role="tablist"
    >
      {options.map((opt) => (
        <Chip
          key={opt.value}
          role="tab"
          aria-selected={value === opt.value}
          active={value === opt.value}
          count={opt.count}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </Chip>
      ))}
    </div>
  );
}
