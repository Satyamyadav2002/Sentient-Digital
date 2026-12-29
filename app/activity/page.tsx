"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { SearchBar } from "@/components/molecules/SearchBar";
import { FilterBar } from "@/components/molecules/FilterBar";
import { EmptyState } from "@/components/molecules/EmptyState";
import { useFinanceStore } from "@/lib/store";
import { buildActivityCsv } from "@/lib/finance";
import { downloadFile, formatRelativeTime, formatShortDate } from "@/lib/format";

const MODULES = [
  "All",
  "AP",
  "AR",
  "PO/GRN",
  "Payments",
  "Recon",
  "Expenses",
  "Compliance",
  "MIS",
  "Settings",
];

export default function ActivityPage() {
  const activities = useFinanceStore((s) => s.activities);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [moduleFilter, setModuleFilter] = useState("All");
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      activities
        .filter((a) => (moduleFilter === "All" ? true : a.module === moduleFilter))
        .filter(
          (a) =>
            !q ||
            a.title.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            (a.actor ?? "").toLowerCase().includes(q)
        ),
    [activities, moduleFilter, q]
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Global Audit Trail"
        title="Activity &"
        italicAccent="system log."
        description="Every mutation across AP, AR, PO/GRN, payment runs, reconciliation, compliance, and settings — persisted locally (latest 200 entries)."
        actions={
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              downloadFile(
                "sentient-audit-trail.csv",
                buildActivityCsv(filtered),
                "text/csv;charset=utf-8"
              );
              pushToast({
                title: "Audit log exported",
                description: `${filtered.length} entries saved as CSV`,
                tone: "info",
              });
            }}
          >
            Export CSV
          </Button>
        }
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search action, vendor, actor…"
            className="w-full sm:max-w-sm"
          />
          <FilterBar
            value={moduleFilter}
            onChange={setModuleFilter}
            options={MODULES.map((m) => ({
              value: m,
              label: m,
              count:
                m === "All"
                  ? activities.length
                  : activities.filter((a) => a.module === m).length,
            }))}
          />
        </div>

        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No matching activity logs"
                description="Try clearing filters or perform an action across the workspace."
              />
            </div>
          ) : (
            <div className="divide-y divide-hairline/80">
              {filtered.map((act) => (
                <div
                  key={act.id}
                  className="flex flex-col gap-2 px-5 py-3.5 hover:bg-surface-hover transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          act.tone === "success"
                            ? "success"
                            : act.tone === "danger"
                            ? "danger"
                            : act.tone === "warning"
                            ? "warning"
                            : act.tone === "accent"
                            ? "accent"
                            : "neutral"
                        }
                      >
                        {act.module}
                      </Badge>
                      {act.href ? (
                        <Link
                          href={act.href}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-accent"
                        >
                          {act.title}
                          <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-ink">{act.title}</span>
                      )}
                    </div>
                    <p className="text-xs text-muted">{act.description}</p>
                  </div>
                  <div className="shrink-0 text-left text-[11px] text-muted sm:text-right tabular-nums">
                    <p className="font-medium text-ink-secondary">{act.actor ?? "Demo User"}</p>
                    <p>
                      {formatShortDate(act.timestamp)} · {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
