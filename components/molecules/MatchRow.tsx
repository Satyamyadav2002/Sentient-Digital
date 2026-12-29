"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Link2, Plus, Sparkles, X } from "lucide-react";
import { BankLine, BookEntry, ReconMatch } from "@/lib/types";
import { reconStatusTone } from "@/lib/ui";
import { formatShortDate } from "@/lib/format";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/cn";

export interface MatchRowProps {
  match: ReconMatch;
  bankLine: BankLine;
  bookEntry: BookEntry | null;
  onAccept: (matchId: string) => void;
  onReject: (matchId: string) => void;
  onCreateEntry: (bankLineId: string) => void;
}

export function MatchRow({
  match,
  bankLine,
  bookEntry,
  onAccept,
  onReject,
  onCreateEntry,
}: MatchRowProps) {
  const isMatched =
    match.status === "auto-matched" || match.status === "accepted";

  return (
    <div
      className={cn(
        "grid grid-cols-1 items-center gap-3 rounded-[16px] border p-3.5 transition-all lg:grid-cols-[1fr_auto_1fr]",
        isMatched && "border-success-border/70 bg-success-soft/25",
        match.status === "suggested" && "border-warning-border bg-warning-soft/35",
        match.status === "unmatched" && "border-danger-border/80 bg-danger-soft/25"
      )}
    >
      {/* Left: Bank statement line */}
      <div className="flex items-start justify-between gap-3 rounded-[12px] border border-hairline bg-surface p-3 shadow-xs">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className={cn(
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-control",
              bankLine.type === "credit"
                ? "bg-success-soft text-success-dark"
                : "bg-danger-soft text-danger-dark"
            )}
          >
            {bankLine.type === "credit" ? (
              <ArrowDownLeft className="h-4 w-4" />
            ) : (
              <ArrowUpRight className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">
              {bankLine.description}
            </p>
            <p className="text-xs text-muted tabular-nums">
              {formatShortDate(bankLine.date)} · {bankLine.reference}
            </p>
          </div>
        </div>
        <Amount
          value={bankLine.amount}
          className={cn(
            "text-sm font-semibold",
            bankLine.type === "credit" ? "text-success-dark" : "text-ink"
          )}
        />
      </div>

      {/* Center: Link status & actions */}
      <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center">
        <Badge tone={reconStatusTone(match.status)} dot>
          {match.status === "auto-matched"
            ? `Auto · ${match.confidence}%`
            : match.status === "accepted"
            ? "Reconciled"
            : match.status === "suggested"
            ? `Suggested · ${match.confidence}%`
            : "Unmatched"}
        </Badge>
        <div className="flex items-center gap-1 text-subtle">
          {match.status === "suggested" ? (
            <Sparkles className="h-3.5 w-3.5 text-warning-dark" />
          ) : (
            <Link2
              className={cn(
                "h-3.5 w-3.5",
                isMatched ? "text-success-dark" : "text-danger"
              )}
            />
          )}
        </div>
        <p className="max-w-[180px] text-[11px] leading-tight text-muted">
          {match.reason}
        </p>
      </div>

      {/* Right: Book entry or actions */}
      {bookEntry ? (
        <div className="flex flex-col gap-2 rounded-[12px] border border-hairline bg-surface p-3 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                {bookEntry.party}
              </p>
              <p className="text-xs text-muted tabular-nums">
                {formatShortDate(bookEntry.date)} · {bookEntry.category} ·{" "}
                {bookEntry.reference}
              </p>
            </div>
            <Amount
              value={bookEntry.amount}
              className="text-sm font-semibold text-ink"
            />
          </div>
          {match.status === "suggested" && (
            <div className="flex items-center justify-end gap-2 border-t border-hairline pt-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => onReject(match.id)}
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="success"
                onClick={() => onAccept(match.id)}
                leftIcon={<Check className="h-3.5 w-3.5" />}
              >
                Accept
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-2.5 rounded-[12px] border border-dashed border-danger-border bg-surface/80 p-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-ink">No matching book entry</p>
            <p className="text-xs text-muted">
              Post a journal entry to close this exception.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onCreateEntry(bankLine.id)}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Create entry
          </Button>
        </div>
      )}
    </div>
  );
}
