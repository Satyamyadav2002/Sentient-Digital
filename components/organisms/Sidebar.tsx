"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FileText,
  ArrowDownLeft,
  GitCompareArrows,
  Receipt,
  BarChart3,
  Settings,
  ArrowUpRight,
  Landmark,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useFinanceStore } from "@/lib/store";
import { computeGstr2bStatus } from "@/lib/finance";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        chip: "bg-accent-soft text-accent border-accent-border/75",
        activePill: "from-accent-soft via-forest-soft/65 to-amber-soft/45 border-accent-border",
        badge: "bg-gradient-to-r from-accent to-forest text-white",
      },
    ],
  },
  {
    label: "Workflows",
    items: [
      {
        href: "/payables",
        label: "Payables (AP)",
        icon: FileText,
        chip: "bg-forest-soft text-forest border-forest-border/75",
        activePill: "from-forest-soft via-accent-soft/65 to-surface border-forest-border",
        badge: "bg-gradient-to-r from-forest to-accent text-white",
      },
      {
        href: "/receivables",
        label: "Receivables (AR)",
        icon: ArrowDownLeft,
        chip: "bg-amber-soft text-amber border-amber-border/80",
        activePill: "from-amber-soft via-warning-soft/60 to-surface border-amber-border",
        badge: "bg-gradient-to-r from-amber-bright to-amber text-white",
      },
      {
        href: "/reconciliation",
        label: "Reconciliation",
        icon: GitCompareArrows,
        chip: "bg-success-soft text-success-dark border-success-border/75",
        activePill: "from-success-soft via-teal-soft/65 to-surface border-success-border",
        badge: "bg-gradient-to-r from-success to-teal text-white",
      },
      {
        href: "/expenses",
        label: "Expenses",
        icon: Receipt,
        chip: "bg-warning-soft text-warning-dark border-warning-border/80",
        activePill: "from-warning-soft via-amber-soft/60 to-surface border-warning-border",
        badge: "bg-gradient-to-r from-amber-bright to-clay text-white",
      },
    ],
  },
  {
    label: "Insights & System",
    items: [
      {
        href: "/compliance",
        label: "GST & TDS",
        icon: Landmark,
        chip: "bg-amber-soft text-amber border-amber-border/75",
        activePill: "from-amber-soft via-warning-soft/50 to-surface border-amber-border",
        badge: "bg-gradient-to-r from-amber-bright to-amber text-white",
      },
      {
        href: "/reports",
        label: "Reports & MIS",
        icon: BarChart3,
        chip: "bg-clay-soft text-clay border-clay-border/75",
        activePill: "from-clay-soft via-amber-soft/50 to-surface border-clay-border",
        badge: "bg-gradient-to-r from-clay to-amber text-white",
      },
      {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        chip: "bg-teal-soft text-teal border-teal-border/75",
        activePill: "from-teal-soft via-accent-soft/55 to-surface border-teal-border",
        badge: "bg-gradient-to-r from-teal to-accent text-white",
      },
    ],
  },
];

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-gradient-to-br from-accent via-forest to-amber-bright text-white shadow-accent-glow ring-1 ring-white/40">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent"
        />
        <svg viewBox="0 0 24 24" className="relative h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4.5 16.5L9.8 11.2L13.6 14.8L19.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="19.5" cy="7.5" r="1.6" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
            Sentient<span className="text-gradient font-bold">.</span>
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber">
            Finance Suite
          </p>
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const expenses = useFinanceStore((s) => s.expenses);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const companyName = useFinanceStore((s) => s.settings.companyName);

  const pendingAp = apInvoices.filter(
    (i) => i.status === "Pending Approval" || i.status === "Captured"
  ).length;
  const pendingExp = expenses.filter((e) => e.status === "Pending Approval").length;
  const openRecon = reconMatches.filter(
    (m) => m.status === "suggested" || m.status === "unmatched"
  ).length;
  const complianceFlagCount = computeGstr2bStatus(apInvoices).rows.filter(
    (r) => r.bucket !== "eligible"
  ).length;

  const badgeCount: Record<string, number> = {
    "/payables": pendingAp,
    "/expenses": pendingExp,
    "/reconciliation": openRecon,
    "/compliance": complianceFlagCount,
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-6 pt-1">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href === "/payables" && pathname.startsWith("/invoices/"));
                const count = badgeCount[item.href];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "group relative flex items-center justify-between rounded-control px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150",
                      active
                        ? "text-ink font-semibold"
                        : "text-ink-secondary hover:bg-surface-subtle/80 hover:text-ink"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className={cn(
                          "absolute inset-0 rounded-control border bg-gradient-to-r shadow-xs",
                          item.activePill
                        )}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-[9px] border transition-transform duration-150 group-hover:scale-105",
                          item.chip
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {item.label}
                    </span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "relative z-10 rounded-pill px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                          active
                            ? item.badge
                            : "bg-surface-subtle text-ink-secondary"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-hairline/90 pt-4">
        <div className="badge-sheen relative overflow-hidden rounded-[18px] border border-accent-border/80 bg-gradient-to-br from-accent-soft via-surface to-amber-soft/75 p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              <span className="h-1.5 w-1.5 rounded-pill bg-success animate-pulse-soft" />
              Local Demo Live
            </span>
            <span className="rounded-md bg-gradient-to-r from-accent to-forest px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
              ₹ INR
            </span>
          </div>
          <p className="mt-2 truncate text-xs font-semibold text-ink">
            {companyName}
          </p>
          <p className="text-[11px] text-ink-secondary/80">FY 2026-27 · Browser persisted</p>
        </div>
        <Link
          href="/"
          className="flex items-center justify-between rounded-control px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-accent-soft/60 hover:text-accent"
        >
          <span>Back to Landing</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-hairline/90 bg-surface/95 backdrop-blur-sm lg:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/35 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[260px] border-r border-hairline bg-surface shadow-modal">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
