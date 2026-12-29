"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { cn } from "@/lib/cn";

export function ToastViewport() {
  const toasts = useFinanceStore((s) => s.toasts);
  const dismissToast = useFinanceStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed bottom-20 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-[16px] border bg-surface p-3.5 shadow-modal",
              toast.tone === "success" && "border-success-border",
              toast.tone === "warning" && "border-warning-border",
              toast.tone === "danger" && "border-danger-border",
              toast.tone === "info" && "border-accent-border"
            )}
          >
            {toast.tone === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
            )}
            {toast.tone === "warning" && (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            )}
            {toast.tone === "danger" && (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            )}
            {toast.tone === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-subtle hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
