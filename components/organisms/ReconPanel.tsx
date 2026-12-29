"use client";

import React, { useMemo, useState } from "react";
import { RefreshCw, CheckCircle2, Sparkles, AlertCircle, Download } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { buildReconCsv } from "@/lib/finance";
import { downloadFile } from "@/lib/format";
import { tokens } from "@/lib/tokens";
import { Button } from "@/components/atoms/Button";
import { FilterBar } from "@/components/molecules/FilterBar";
import { MatchRow } from "@/components/molecules/MatchRow";
import { BorderBeam } from "@/components/motion/BorderBeam";

export function ReconPanel() {
  const bankLines = useFinanceStore((s) => s.bankLines);
  const bookEntries = useFinanceStore((s) => s.bookEntries);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const acceptReconMatch = useFinanceStore((s) => s.acceptReconMatch);
  const rejectReconMatch = useFinanceStore((s) => s.rejectReconMatch);
  const createBookEntryForUnmatched = useFinanceStore(
    (s) => s.createBookEntryForUnmatched
  );
  const runAutoMatch = useFinanceStore((s) => s.runAutoMatch);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [filter, setFilter] = useState("all");
  const [matching, setMatching] = useState(false);

  const counts = useMemo(() => {
    const matched = reconMatches.filter(
      (m) => m.status === "auto-matched" || m.status === "accepted"
    ).length;
    const suggested = reconMatches.filter((m) => m.status === "suggested").length;
    const unmatched = reconMatches.filter((m) => m.status === "unmatched").length;
    return { total: reconMatches.length, matched, suggested, unmatched };
  }, [reconMatches]);

  const matchRate = counts.total
    ? Math.round((counts.matched / counts.total) * 100)
    : 0;

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - matchRate / 100);

  const filtered = reconMatches.filter((m) => {
    if (filter === "all") return true;
    if (filter === "matched")
      return m.status === "auto-matched" || m.status === "accepted";
    return m.status === filter;
  });

  const handleRun = () => {
    setMatching(true);
    window.setTimeout(() => {
      runAutoMatch();
      setMatching(false);
    }, 950);
  };

  const handleExport = () => {
    downloadFile(
      "sentient-bank-reconciliation.csv",
      buildReconCsv(reconMatches, bankLines, bookEntries),
      "text/csv;charset=utf-8"
    );
    pushToast({
      title: "Reconciliation CSV exported",
      description: `${reconMatches.length} bank lines exported`,
      tone: "info",
    });
  };

  return (
    <div className="space-y-5">
      {/* Summary Header Card with Ring & BorderBeam */}
      <BorderBeam
        className="rounded-card shadow-card"
        innerClassName="flex flex-col gap-5 rounded-[20.5px] bg-gradient-to-br from-accent-soft/80 via-surface to-amber-soft/65 p-6 md:flex-row md:items-center md:justify-between"
        durationSec={9}
      >
        <div className="flex items-center gap-5">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
              <defs>
                <linearGradient id="recon-ring-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={tokens.colors.emerald} />
                  <stop offset="100%" stopColor={tokens.colors.amberBright} />
                </linearGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={tokens.colors.hairline}
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="url(#recon-ring-grad)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <span className="absolute text-xl font-bold text-ink tabular-nums">
              {matchRate}%
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-ink">
              HDFC Bank Statement · Dec 2026
            </h2>
            <p className="text-xs text-muted">
              Matching engine evaluates amount proximity, settlement date drift &amp; UTR/party similarity.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-success-dark">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {counts.matched} Matched
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-warning-dark">
                <Sparkles className="h-3.5 w-3.5" />
                {counts.suggested} Suggested
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-danger-dark">
                <AlertCircle className="h-3.5 w-3.5" />
                {counts.unmatched} Unmatched
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            onClick={handleExport}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
          <Button
            onClick={handleRun}
            loading={matching}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Run auto-match
          </Button>
        </div>
      </BorderBeam>

      {/* Filters */}
      <FilterBar
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All lines", count: counts.total },
          { value: "matched", label: "Matched", count: counts.matched },
          { value: "suggested", label: "Suggested", count: counts.suggested },
          { value: "unmatched", label: "Unmatched", count: counts.unmatched },
        ]}
      />

      {/* Column headers */}
      <div className="hidden grid-cols-[1fr_180px_1fr] px-4 text-[11px] font-semibold uppercase tracking-wider text-muted lg:grid">
        <span>Bank Statement Line</span>
        <span className="text-center">Match Score</span>
        <span>Ledger Book Entry</span>
      </div>

      {/* Match rows */}
      <div className="space-y-3">
        {filtered.map((match) => {
          const bankLine = bankLines.find((b) => b.id === match.bankLineId);
          if (!bankLine) return null;
          const bookEntry = match.bookEntryId
            ? bookEntries.find((e) => e.id === match.bookEntryId) ?? null
            : null;
          return (
            <MatchRow
              key={match.id}
              match={match}
              bankLine={bankLine}
              bookEntry={bookEntry}
              onAccept={acceptReconMatch}
              onReject={rejectReconMatch}
              onCreateEntry={(bankId) => createBookEntryForUnmatched(bankId)}
            />
          );
        })}
      </div>
    </div>
  );
}
