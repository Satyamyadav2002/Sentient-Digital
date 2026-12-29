import React from "react";
import { CheckCircle2, Sparkles, IndianRupee, ShieldCheck } from "lucide-react";

export function HeroFallback() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center"
    >
      <div className="absolute h-72 w-72 rounded-full bg-accent/15 blur-[76px]" />
      <div className="absolute -bottom-6 right-8 h-60 w-60 rounded-full bg-amber-bright/20 blur-[68px]" />
      <div className="absolute left-6 bottom-2 h-44 w-44 rounded-full bg-teal/15 blur-[64px]" />

      <div className="relative h-[320px] w-[320px] sm:h-[360px] sm:w-[360px]">
        {/* Back card: PO match */}
        <div className="absolute left-2 top-10 h-60 w-52 -rotate-[11deg] rounded-[24px] border border-amber-border bg-gradient-to-br from-surface via-amber-soft/70 to-canvas p-5 shadow-lift">
          <div className="flex items-center justify-between">
            <span className="h-2.5 w-16 rounded-pill bg-gradient-to-r from-amber-bright to-amber" />
            <ShieldCheck className="h-4 w-4 text-amber" />
          </div>
          <div className="mt-4 space-y-2.5">
            <div className="h-2 w-full rounded-pill bg-amber-border/70" />
            <div className="h-2 w-4/5 rounded-pill bg-accent-border/60" />
            <div className="h-2 w-3/5 rounded-pill bg-surface-subtle" />
          </div>
          {/* Mini emerald & amber bar preview */}
          <div className="mt-6 flex h-12 items-end gap-1.5 px-1">
            {[
              { h: 44, c: "from-accent to-forest" },
              { h: 70, c: "from-amber-bright to-amber" },
              { h: 56, c: "from-teal to-accent" },
              { h: 86, c: "from-success to-teal" },
              { h: 72, c: "from-amber to-clay" },
              { h: 96, c: "from-accent to-amber-bright" },
            ].map((bar, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t-md bg-gradient-to-t ${bar.c}`}
                style={{ height: `${bar.h}%` }}
              />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-amber-border/70 pt-3">
            <span className="text-[11px] font-semibold text-amber">PO-26-412</span>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </div>
        </div>

        {/* Front hero card: Invoice */}
        <div className="animate-float-slow absolute right-2 top-3 h-[276px] w-[228px] rotate-[5deg] rounded-[26px] border border-accent-border bg-gradient-to-br from-surface via-surface to-accent-soft/65 p-5 shadow-modal card-bevel">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-accent via-forest to-amber-bright text-white shadow-accent-glow">
              <IndianRupee className="h-4 w-4" />
            </span>
            <span className="rounded-pill border border-success-border bg-success-soft px-2.5 py-0.5 text-[10px] font-semibold text-success-dark">
              98% Match
            </span>
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            Vendor Invoice
          </p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink tabular-nums">
            ₹1,24,500
          </p>
          <div className="mt-4 space-y-2 rounded-[12px] border border-hairline bg-canvas/80 p-2.5 text-[11px]">
            <div className="flex justify-between text-muted">
              <span>CGST + SGST</span>
              <span className="font-medium tabular-nums text-ink">₹18,992</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>GSTIN Check</span>
              <span className="font-semibold text-success-dark">Verified</span>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 rounded-[11px] border border-accent-border/70 bg-accent-soft px-3 py-2 text-[11px] font-semibold text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            Auto-routed for close
          </div>
        </div>
      </div>
    </div>
  );
}
