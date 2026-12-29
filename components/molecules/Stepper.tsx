import React from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StepItem {
  label: string;
  detail?: string;
}

export function Stepper({
  steps,
  activeIndex,
}: {
  steps: StepItem[];
  activeIndex: number; // steps.length means all done
}) {
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;
        return (
          <li key={step.label} className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border text-xs font-semibold transition-colors",
                done && "border-success bg-success text-white",
                active && "border-accent bg-accent-soft text-accent",
                !done && !active && "border-hairline-strong bg-surface text-subtle"
              )}
            >
              {done ? (
                <Check className="h-3.5 w-3.5" />
              ) : active ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                i + 1
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-sm font-medium",
                  done || active ? "text-ink" : "text-muted"
                )}
              >
                {step.label}
              </p>
              {step.detail && (
                <p className="text-xs text-muted">{step.detail}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
