"use client";

import React, { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  globalShortcut?: boolean;
  onFocus?: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onClear?: () => void;
  autoComplete?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search vendors, invoices, GSTIN…",
  className,
  globalShortcut = false,
  onFocus,
  onKeyDown,
  onClear,
  autoComplete = "off",
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!globalShortcut) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (e.key === "/" && !isEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [globalShortcut]);

  return (
    <div className={cn("relative flex items-center", className)}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-subtle" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        autoComplete={autoComplete}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-control border border-hairline bg-surface pl-9 pr-14 text-sm text-ink placeholder:text-subtle shadow-xs transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            onClear?.();
            inputRef.current?.focus();
          }}
          className="absolute right-2.5 rounded-pill p-1 text-subtle hover:bg-surface-subtle hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : globalShortcut ? (
        <kbd className="pointer-events-none absolute right-2.5 rounded-md border border-hairline bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted">
          /
        </kbd>
      ) : null}
    </div>
  );
}
