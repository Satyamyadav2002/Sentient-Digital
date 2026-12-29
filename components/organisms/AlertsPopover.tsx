"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, AlertCircle, AlertTriangle, Info } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { computeSmartAlerts } from "@/lib/finance";
import { cn } from "@/lib/cn";

export function AlertsPopover() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const complianceFilings = useFinanceStore((s) => s.complianceFilings);
  const itcMismatches = useFinanceStore((s) => s.itcMismatches);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const settings = useFinanceStore((s) => s.settings);
  const readAlertIds = useFinanceStore((s) => s.readAlertIds);
  const markAlertRead = useFinanceStore((s) => s.markAlertRead);
  const markAllAlertsRead = useFinanceStore((s) => s.markAllAlertsRead);

  const alerts = useMemo(
    () =>
      computeSmartAlerts({
        apInvoices,
        arInvoices,
        reconMatches,
        expenses,
        complianceFilings,
        itcMismatches,
        misSeries,
        settings,
      }),
    [
      apInvoices,
      arInvoices,
      reconMatches,
      expenses,
      complianceFilings,
      itcMismatches,
      misSeries,
      settings,
    ]
  );

  const unreadAlerts = alerts.filter((a) => !readAlertIds.includes(a.id));

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`${unreadAlerts.length} unread smart alerts`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-control border border-hairline bg-surface text-ink-secondary shadow-xs transition-colors hover:border-amber-border hover:bg-amber-soft/60 hover:text-amber"
      >
        <Bell className="h-4 w-4" />
        {unreadAlerts.length > 0 && (
          <span
            suppressHydrationWarning
            className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-pill bg-amber-bright px-1 text-[10px] font-bold text-white shadow-sm tabular-nums ring-2 ring-surface"
          >
            {unreadAlerts.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Smart alerts"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] max-w-[92vw] overflow-hidden rounded-[18px] border border-hairline-strong bg-surface shadow-modal"
        >
          <div className="flex items-center justify-between border-b border-hairline bg-canvas px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-ink">Smart Alerts</p>
              <p className="text-[11px] text-muted tabular-nums">
                {unreadAlerts.length} unread of {alerts.length} active
              </p>
            </div>
            {unreadAlerts.length > 0 && (
              <button
                type="button"
                onClick={() => markAllAlertsRead(alerts.map((a) => a.id))}
                className="inline-flex items-center gap-1 rounded-pill border border-hairline-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-accent-border hover:text-accent"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-hairline/70">
            {alerts.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-semibold text-ink">All clear</p>
                <p className="mt-1 text-xs text-muted">
                  No overdue AR, tax deadlines, ITC mismatches, or SLA warnings.
                </p>
              </div>
            ) : (
              alerts.map((alert) => {
                const isRead = readAlertIds.includes(alert.id);
                return (
                  <div
                    key={alert.id}
                    className={cn(
                      "flex items-start gap-2.5 px-4 py-3 transition-colors",
                      isRead ? "bg-surface opacity-70" : "bg-amber-soft/20"
                    )}
                  >
                    {alert.severity === "danger" ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    ) : alert.severity === "warning" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    )}
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          markAlertRead(alert.id);
                          setOpen(false);
                          router.push(alert.href);
                        }}
                        className="text-left"
                      >
                        <p className="text-xs font-semibold text-ink hover:text-accent">
                          {alert.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted leading-snug">
                          {alert.detail}
                        </p>
                      </button>
                      <div className="mt-1.5 flex items-center gap-2 text-[10px]">
                        <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-medium text-ink-secondary">
                          {alert.category}
                        </span>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => markAlertRead(alert.id)}
                            className="font-semibold text-accent hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
