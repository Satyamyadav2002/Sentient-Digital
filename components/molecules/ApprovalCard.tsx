"use client";

import React from "react";
import Link from "next/link";
import { Check, X, ShieldAlert } from "lucide-react";
import { ApprovalLevel } from "@/lib/types";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/cn";

export interface ApprovalCardProps {
  id: string;
  type: "AP" | "Expense";
  title: string;
  subtitle: string;
  amount: number;
  level: ApprovalLevel;
  href: string;
  policyWarning?: string;
  onApprove: () => void;
  onReject: () => void;
}

export function ApprovalCard({
  type,
  title,
  subtitle,
  amount,
  level,
  href,
  policyWarning,
  onApprove,
  onReject,
}: ApprovalCardProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-3 overflow-hidden rounded-[16px] border border-hairline bg-surface p-4 pl-5 transition-all hover:border-hairline-strong hover:shadow-sm sm:flex-row sm:items-center sm:justify-between",
        "before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-r-pill",
        policyWarning
          ? "before:bg-warning"
          : type === "AP"
          ? "before:bg-accent"
          : "before:bg-amber-bright"
      )}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={type === "AP" ? "accent" : "amber"}>{type}</Badge>
          <Badge
            tone={
              level === "Finance Head"
                ? "danger"
                : level === "Manager"
                ? "warning"
                : "success"
            }
          >
            {level}
          </Badge>
          {policyWarning && (
            <span className="inline-flex items-center gap-1 rounded-pill bg-warning-soft px-2 py-0.5 text-[10.5px] font-semibold text-warning-dark">
              <ShieldAlert className="h-3 w-3" />
              {policyWarning}
            </span>
          )}
        </div>
        <Link
          href={href}
          className="block truncate text-sm font-semibold text-ink hover:text-accent transition-colors"
        >
          {title}
        </Link>
        <p className="truncate text-xs text-muted">{subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <Amount value={amount} className="text-sm font-semibold text-ink" />
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="danger"
            onClick={onReject}
            aria-label={`Reject ${title}`}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="success"
            onClick={onApprove}
            aria-label={`Approve ${title}`}
          >
            <Check className="h-3.5 w-3.5" />
            Approve
          </Button>
        </div>
      </div>
    </div>
  );
}
