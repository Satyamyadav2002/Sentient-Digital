"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Building2,
  Users,
  ArrowDownLeft,
  ArrowUpRight,
  SearchX,
} from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import { apStatusTone, arStatusTone } from "@/lib/ui";
import { slugifyParty } from "@/lib/finance";
import { formatINR } from "@/lib/format";
import { SearchBar } from "@/components/molecules/SearchBar";
import { Badge } from "@/components/atoms/Badge";
import { cn } from "@/lib/cn";

interface SearchResultItem {
  key: string;
  title: string;
  subtitle: string;
  meta: string;
  badgeLabel: string;
  badgeTone: ReturnType<typeof apStatusTone> | "neutral";
  href: string;
  nextSearch?: string;
}

export function GlobalSearch() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const setGlobalSearch = useFinanceStore((s) => s.setGlobalSearch);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const q = globalSearch.trim().toLowerCase();

  const grouped = useMemo(() => {
    if (!q) {
      return {
        payables: [] as SearchResultItem[],
        vendors: [] as SearchResultItem[],
        customers: [] as SearchResultItem[],
        receivables: [] as SearchResultItem[],
      };
    }

    const payables: SearchResultItem[] = apInvoices
      .filter(
        (i) =>
          i.invoiceNo.toLowerCase().includes(q) ||
          i.vendor.toLowerCase().includes(q) ||
          i.gstin.toLowerCase().includes(q) ||
          i.poNumber.toLowerCase().includes(q) ||
          (i.grnNumber ?? "").toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((i) => ({
        key: `ap-${i.id}`,
        title: `${i.vendor} · ${i.invoiceNo}`,
        subtitle: i.gstin ? `GSTIN ${i.gstin}` : "No GSTIN provided",
        meta: formatINR(i.totalAmount),
        badgeLabel: i.status,
        badgeTone: apStatusTone(i.status),
        href: `/invoices/${i.id}`,
        nextSearch: "",
      }));

    const vendorMap = new Map<
      string,
      { vendor: string; gstin: string; count: number; total: number }
    >();
    for (const inv of apInvoices) {
      if (
        !inv.vendor.toLowerCase().includes(q) &&
        !inv.gstin.toLowerCase().includes(q)
      )
        continue;
      const existing = vendorMap.get(inv.vendor);
      if (existing) {
        existing.count += 1;
        existing.total += inv.totalAmount;
        if (!existing.gstin && inv.gstin) existing.gstin = inv.gstin;
      } else {
        vendorMap.set(inv.vendor, {
          vendor: inv.vendor,
          gstin: inv.gstin,
          count: 1,
          total: inv.totalAmount,
        });
      }
    }

    const vendors: SearchResultItem[] = Array.from(vendorMap.values())
      .slice(0, 3)
      .map((v) => ({
        key: `vendor-${v.vendor}`,
        title: v.vendor,
        subtitle: v.gstin ? `Vendor 360° · ${v.gstin}` : "Vendor 360°",
        meta: formatINR(v.total),
        badgeLabel: `${v.count} ${v.count === 1 ? "bill" : "bills"}`,
        badgeTone: "neutral",
        href: `/vendors/${slugifyParty(v.vendor)}`,
        nextSearch: "",
      }));

    const custMap = new Map<
      string,
      { customer: string; gstin: string; count: number; total: number }
    >();
    for (const inv of arInvoices) {
      if (
        !inv.customer.toLowerCase().includes(q) &&
        !inv.gstin.toLowerCase().includes(q)
      )
        continue;
      const existing = custMap.get(inv.customer);
      if (existing) {
        existing.count += 1;
        existing.total += inv.totalAmount;
      } else {
        custMap.set(inv.customer, {
          customer: inv.customer,
          gstin: inv.gstin,
          count: 1,
          total: inv.totalAmount,
        });
      }
    }

    const customers: SearchResultItem[] = Array.from(custMap.values())
      .slice(0, 3)
      .map((c) => ({
        key: `cust-${c.customer}`,
        title: c.customer,
        subtitle: c.gstin ? `Customer 360° · ${c.gstin}` : "Customer 360°",
        meta: formatINR(c.total),
        badgeLabel: `${c.count} ${c.count === 1 ? "inv" : "invs"}`,
        badgeTone: "neutral",
        href: `/customers/${slugifyParty(c.customer)}`,
        nextSearch: "",
      }));

    const receivables: SearchResultItem[] = arInvoices
      .filter(
        (i) =>
          i.invoiceNo.toLowerCase().includes(q) ||
          i.customer.toLowerCase().includes(q) ||
          i.gstin.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((i) => ({
        key: `ar-${i.id}`,
        title: `${i.customer} · ${i.invoiceNo}`,
        subtitle: i.gstin ? `GSTIN ${i.gstin}` : "No GSTIN provided",
        meta: formatINR(i.totalAmount),
        badgeLabel: i.status,
        badgeTone: arStatusTone(i.status),
        href: `/customers/${slugifyParty(i.customer)}`,
        nextSearch: "",
      }));

    return { payables, vendors, customers, receivables };
  }, [q, apInvoices, arInvoices]);

  const flatResults = useMemo(
    () => [
      ...grouped.payables,
      ...grouped.vendors,
      ...grouped.customers,
      ...grouped.receivables,
    ],
    [grouped]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [q]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const handleSelect = (item: SearchResultItem) => {
    setOpen(false);
    if (item.nextSearch !== undefined) setGlobalSearch(item.nextSearch);
    router.push(item.href);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!q || flatResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = flatResults[activeIndex];
      if (target) handleSelect(target);
    }
  };

  const showDropdown = open && q.length > 0;
  let runningIdx = 0;

  const renderSection = (
    label: string,
    icon: React.ReactNode,
    items: SearchResultItem[]
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="py-1.5">
        <p className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
          {icon}
          {label}
        </p>
        {items.map((item) => {
          const itemIdx = runningIdx++;
          const isActive = itemIdx === activeIndex;
          return (
            <button
              key={item.key}
              type="button"
              role="option"
              aria-selected={isActive}
              onMouseEnter={() => setActiveIndex(itemIdx)}
              onClick={() => handleSelect(item)}
              className={cn(
                "flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors",
                isActive ? "bg-accent-soft/80" : "hover:bg-surface-hover"
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted tabular-nums">
                  {item.subtitle}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="text-right">
                  <p className="text-xs font-semibold text-ink tabular-nums">
                    {item.meta}
                  </p>
                  <Badge tone={item.badgeTone} className="mt-0.5 px-2 py-0 text-[10px]">
                    {item.badgeLabel}
                  </Badge>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <SearchBar
        value={globalSearch}
        onChange={(v) => {
          setGlobalSearch(v);
          setOpen(true);
        }}
        onFocus={() => {
          if (globalSearch.trim()) setOpen(true);
        }}
        onClear={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        globalShortcut
        placeholder="Search invoices, vendors, customers, GSTIN…"
        className="w-full"
      />

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[440px] overflow-y-auto rounded-[18px] border border-hairline-strong bg-surface shadow-modal"
        >
          {flatResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-control bg-surface-subtle text-muted">
                <SearchX className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ink">
                No results for &ldquo;{globalSearch.trim()}&rdquo;
              </p>
              <p className="mt-1 text-xs text-muted">
                Try an invoice #, vendor, customer name, PO, or 15-char GSTIN.
              </p>
              <button
                type="button"
                onClick={() => {
                  setGlobalSearch("");
                  setOpen(false);
                }}
                className="mt-3 text-xs font-semibold text-accent hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="divide-y divide-hairline/70">
              {renderSection(
                "Vendor Invoices (AP)",
                <FileText className="h-3 w-3 text-accent" />,
                grouped.payables
              )}
              {renderSection(
                "Vendors (360°)",
                <Building2 className="h-3 w-3 text-amber" />,
                grouped.vendors
              )}
              {renderSection(
                "Customers (360°)",
                <Users className="h-3 w-3 text-teal" />,
                grouped.customers
              )}
              {renderSection(
                "Customer Invoices (AR)",
                <ArrowDownLeft className="h-3 w-3 text-forest" />,
                grouped.receivables
              )}
              <div className="flex items-center justify-between bg-canvas/70 px-3 py-2 text-[10.5px] text-muted">
                <span>
                  {flatResults.length} {flatResults.length === 1 ? "match" : "matches"}
                </span>
                <span>↑↓ navigate · Enter open · Esc close</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
