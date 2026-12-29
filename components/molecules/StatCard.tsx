"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { tokens } from "@/lib/tokens";
import { formatINR } from "@/lib/format";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

export interface StatCardProps {
  label: string;
  value: number;
  format?: "currency" | "percent" | "number";
  suffix?: string;
  delta?: string;
  deltaTone?: "success" | "warning" | "danger" | "neutral";
  icon?: React.ReactNode;
  accent?: "emerald" | "amber" | "success" | "warning" | "danger";
  subtitle?: string;
  sparkline?: number[];
  className?: string;
}

const cardWash = {
  emerald: "bg-gradient-to-br from-surface via-accent-soft/65 to-forest-soft/60 border-accent-border/80",
  amber: "bg-gradient-to-br from-surface via-amber-soft/75 to-surface border-amber-border/85",
  success: "bg-gradient-to-br from-surface via-success-soft/60 to-teal-soft/55 border-success-border/80",
  warning: "bg-gradient-to-br from-surface via-warning-soft/75 to-amber-soft/45 border-warning-border/85",
  danger: "bg-gradient-to-br from-surface via-clay-soft/70 to-danger-soft/50 border-clay-border/85",
};

const iconTone = {
  emerald: "bg-gradient-to-br from-accent to-forest text-white border-transparent shadow-accent-glow",
  amber: "bg-gradient-to-br from-amber-bright to-amber text-white border-transparent shadow-sm",
  success: "bg-gradient-to-br from-success to-teal text-white border-transparent shadow-sm",
  warning: "bg-gradient-to-br from-warning to-clay text-white border-transparent shadow-sm",
  danger: "bg-gradient-to-br from-clay to-danger text-white border-transparent shadow-sm",
};

const topBarTone = {
  emerald: "from-accent via-teal to-amber-bright",
  amber: "from-amber-bright via-amber to-accent",
  success: "from-success via-teal to-accent",
  warning: "from-amber-bright via-warning to-clay",
  danger: "from-clay via-danger to-warning",
};

const sparkColorMap = {
  emerald: tokens.colors.emerald,
  amber: tokens.colors.amberBright,
  success: tokens.colors.success,
  warning: tokens.colors.warning,
  danger: tokens.colors.clay,
};

function MiniSparkline({
  points,
  color,
}: {
  points: number[];
  color: string;
}) {
  if (points.length < 2) return null;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const w = 82;
  const h = 28;
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - 3 - ((p - min) / span) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const d = `M ${coords.join(" L ")}`;
  const areaD = `${d} L ${w},${h} L 0,${h} Z`;
  const gradId = `spk-${color.replace("#", "")}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.32} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  format = "currency",
  suffix = "",
  delta,
  deltaTone = "success",
  icon,
  accent = "emerald",
  subtitle,
  sparkline,
  className,
}: StatCardProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 1) {
      setDisplay(value);
      return;
    }
    const duration = 550;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(start + diff * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const rendered =
    format === "currency"
      ? formatINR(display)
      : format === "percent"
      ? `${Math.round(display)}%`
      : `${Math.round(display).toLocaleString("en-IN")}${suffix}`;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn("h-full", className)}
    >
      <SpotlightCard
        className={cn(
          "group h-full rounded-card border p-5 card-bevel transition-shadow hover:shadow-lift",
          cardWash[accent]
        )}
      >
        {/* Vivid top gradient ribbon */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 top-0 h-[3.5px] bg-gradient-to-r",
            topBarTone[accent]
          )}
        />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-secondary/80">
              {label}
            </p>
            <p className="text-[27px] font-bold tracking-[-0.032em] text-ink tabular-nums leading-tight">
              {rendered}
            </p>
          </div>
          {icon && (
            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3",
                iconTone[accent]
              )}
            >
              {icon}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="space-y-1">
            {delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold bg-surface/92 shadow-xs",
                  deltaTone === "success" && "border-success-border text-success-dark",
                  deltaTone === "warning" && "border-warning-border text-warning-dark",
                  deltaTone === "danger" && "border-clay-border text-clay",
                  deltaTone === "neutral" && "border-hairline text-muted"
                )}
              >
                {deltaTone === "success" ? (
                  <TrendingUp className="h-3 w-3" />
                ) : deltaTone === "danger" ? (
                  <TrendingDown className="h-3 w-3" />
                ) : null}
                {delta}
              </span>
            )}
            {subtitle && (
              <p className="text-[11px] font-medium text-muted">{subtitle}</p>
            )}
          </div>
          {sparkline && (
            <MiniSparkline points={sparkline} color={sparkColorMap[accent]} />
          )}
        </div>
      </SpotlightCard>
    </motion.div>
  );
}
