"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { tokens } from "@/lib/tokens";
import { formatINR } from "@/lib/format";

export interface StatCardProps {
  label: string;
  value: number;
  format?: "currency" | "percent" | "number";
  suffix?: string;
  delta?: string;
  deltaTone?: "success" | "warning" | "danger" | "neutral";
  icon?: React.ReactNode;
  accent?: "indigo" | "cyan" | "success" | "warning" | "danger";
  subtitle?: string;
  sparkline?: number[];
  className?: string;
}

const cardWash = {
  indigo: "bg-gradient-to-br from-surface via-accent-soft/55 to-violet-soft/65 border-accent-border/75",
  cyan: "bg-gradient-to-br from-surface via-cyan-soft/60 to-teal-soft/65 border-cyan-border/80",
  success: "bg-gradient-to-br from-surface via-success-soft/60 to-teal-soft/55 border-success-border/80",
  warning: "bg-gradient-to-br from-surface via-warning-soft/70 to-rose-soft/40 border-warning-border/85",
  danger: "bg-gradient-to-br from-surface via-rose-soft/70 to-danger-soft/55 border-rose-border/85",
};

const iconTone = {
  indigo: "bg-gradient-to-br from-accent to-violet text-white border-transparent shadow-indigo-glow",
  cyan: "bg-gradient-to-br from-cyan to-teal text-white border-transparent shadow-sm",
  success: "bg-gradient-to-br from-success to-teal text-white border-transparent shadow-sm",
  warning: "bg-gradient-to-br from-warning to-rose text-white border-transparent shadow-sm",
  danger: "bg-gradient-to-br from-rose to-danger text-white border-transparent shadow-sm",
};

const topBarTone = {
  indigo: "from-accent via-violet to-cyan",
  cyan: "from-cyan via-teal to-success",
  success: "from-success via-teal to-cyan",
  warning: "from-warning via-rose to-violet",
  danger: "from-rose via-danger to-warning",
};

const sparkColorMap = {
  indigo: tokens.colors.violet,
  cyan: tokens.colors.teal,
  success: tokens.colors.success,
  warning: tokens.colors.warning,
  danger: tokens.colors.rose,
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
  accent = "indigo",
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
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative overflow-hidden rounded-card border p-5 card-bevel transition-all hover:shadow-lift",
        cardWash[accent],
        className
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-secondary/80">
            {label}
          </p>
          <p className="text-[26px] font-bold tracking-[-0.03em] text-ink tabular-nums leading-tight">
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
                "inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold bg-surface/90 shadow-xs",
                deltaTone === "success" && "border-success-border text-success-dark",
                deltaTone === "warning" && "border-warning-border text-warning-dark",
                deltaTone === "danger" && "border-rose-border text-rose",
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
    </motion.div>
  );
}
