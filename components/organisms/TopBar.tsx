"use client";

import React from "react";
import Link from "next/link";
import { Menu, Bell, Sparkles } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { SearchBar } from "@/components/molecules/SearchBar";
import { Avatar } from "@/components/atoms/Avatar";

export function TopBar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const setGlobalSearch = useFinanceStore((s) => s.setGlobalSearch);
  const companyName = useFinanceStore((s) => s.settings.companyName);
  const fyLabel = useFinanceStore((s) => s.settings.fyLabel);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const expenses = useFinanceStore((s) => s.expenses);

  const awaitingCount =
    apInvoices.filter((i) => i.status === "Pending Approval" || i.status === "Captured").length +
    expenses.filter((e) => e.status === "Pending Approval").length;

  return (
    <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between gap-4 border-b border-hairline/80 bg-surface/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-hairline bg-surface text-ink-secondary shadow-xs hover:bg-surface-subtle lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <SearchBar
          value={globalSearch}
          onChange={setGlobalSearch}
          globalShortcut
          placeholder="Search invoices, vendors, GSTIN…"
          className="w-full max-w-md"
        />
      </div>

      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-pill border border-violet-border/80 bg-gradient-to-r from-accent-soft via-violet-soft to-cyan-soft px-3.5 py-1.5 text-[11px] font-semibold text-ink shadow-xs sm:flex">
          <Sparkles className="h-3.5 w-3.5 text-violet" />
          <span>Month-End Open</span>
          <span className="h-3 w-px bg-violet-border" />
          <span className="text-accent font-semibold">{fyLabel}</span>
        </div>

        <Link
          href="/dashboard#approvals"
          aria-label={`${awaitingCount} items awaiting approval`}
          className="relative flex h-9 w-9 items-center justify-center rounded-control border border-hairline bg-surface text-ink-secondary shadow-xs transition-all hover:border-rose-border hover:bg-rose-soft/50 hover:text-rose"
        >
          <Bell className="h-4 w-4" />
          {awaitingCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-pill bg-gradient-to-r from-rose to-danger px-1 text-[10px] font-bold text-white shadow-sm tabular-nums ring-2 ring-surface">
              {awaitingCount}
            </span>
          )}
        </Link>

        <div className="hidden items-center gap-2.5 border-l border-hairline pl-3 md:flex">
          <div className="rounded-pill bg-gradient-to-tr from-accent via-violet to-cyan p-[2px]">
            <div className="rounded-pill bg-surface p-[1px]">
              <Avatar name="Rohan Deshmukh" size="sm" />
            </div>
          </div>
          <div className="leading-tight">
            <p className="max-w-[155px] truncate text-xs font-semibold text-ink">
              {companyName}
            </p>
            <p className="text-[11px] text-muted">CFO · Demo Workspace</p>
          </div>
        </div>
      </div>
    </header>
  );
}
