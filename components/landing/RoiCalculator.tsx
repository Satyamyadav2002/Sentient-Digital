"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";
import { formatINR } from "@/lib/format";
import { Button } from "@/components/atoms/Button";

export function RoiCalculator() {
  const [monthlyInvoices, setMonthlyInvoices] = useState(400);
  const [teamSize, setTeamSize] = useState(3);
  const [hourlyRate, setHourlyRate] = useState(450);

  // Transparent conservative assumptions:
  // Manual AP + GST + bank recon ≈ 10 min/invoice; automation cuts ~65% manual time.
  const manualHours = Math.round((monthlyInvoices * 10) / 60);
  const savedHours = Math.round(manualHours * 0.65);
  const monthlySavings = savedHours * hourlyRate;
  const annualSavings = monthlySavings * 12;
  const hoursPerPerson = teamSize > 0 ? Math.round(savedHours / teamSize) : savedHours;

  return (
    <div className="rounded-[20px] border border-hairline-strong bg-surface p-6 shadow-card sm:p-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              <Calculator className="h-3.5 w-3.5" />
              Estimate Your Time &amp; Cost Savings
            </div>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-ink">
              What does manual month-end actually cost your team?
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              Based on 10 minutes of manual entry, GSTIN check, and Tally booking per vendor invoice, with 65% time recovered via workflow automation.
            </p>
          </div>

          <div className="space-y-5">
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-ink-secondary">Monthly vendor invoices</span>
                <span className="font-semibold text-ink tabular-nums">
                  {monthlyInvoices.toLocaleString("en-IN")} invoices / mo
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={5000}
                step={50}
                value={monthlyInvoices}
                onChange={(e) => setMonthlyInvoices(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-subtle accent-emerald-800"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-ink-secondary">Finance team members</span>
                <span className="font-semibold text-ink tabular-nums">
                  {teamSize} {teamSize === 1 ? "person" : "people"}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                step={1}
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-subtle accent-emerald-800"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-ink-secondary">Avg loaded hourly cost (₹)</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatINR(hourlyRate)} / hr
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={1500}
                step={50}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-subtle accent-emerald-800"
              />
            </label>
          </div>
        </div>

        <div className="rounded-[16px] border border-accent-border bg-accent-soft/45 p-6 lg:col-span-5 space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              Estimated Annual Cost Reclaimed
            </p>
            <p className="mt-1.5 text-4xl font-bold tracking-[-0.03em] text-ink tabular-nums">
              {formatINR(annualSavings)}
            </p>
            <p className="mt-1 text-xs text-muted tabular-nums">
              {formatINR(monthlySavings)} / month saved across {teamSize}{" "}
              {teamSize === 1 ? "member" : "members"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-accent-border/70 pt-4 text-xs">
            <div>
              <p className="text-muted">Hours saved / mo</p>
              <p className="mt-0.5 text-xl font-semibold text-ink tabular-nums">
                {savedHours} hrs
              </p>
            </div>
            <div>
              <p className="text-muted">Freed per person</p>
              <p className="mt-0.5 text-xl font-semibold text-ink tabular-nums">
                {hoursPerPerson} hrs / mo
              </p>
            </div>
          </div>

          <Link href="/payables" className="block">
            <Button className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Test invoice workflow live
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
