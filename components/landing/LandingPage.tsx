"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  FileText,
  ArrowDownLeft,
  GitCompareArrows,
  Receipt,
  Landmark,
  BarChart3,
  ShieldCheck,
  Check,
  Minus,
  Send,
  Lock,
  Database,
  FileCode2,
} from "lucide-react";
import { BrandMark } from "@/components/organisms/Sidebar";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/atoms/Modal";
import { ToastViewport } from "@/components/molecules/Toast";
import { LenisProvider } from "@/components/motion/LenisProvider";
import { ScrollProgressRail } from "@/components/motion/ScrollProgressRail";
import { KineticManifesto } from "@/components/motion/KineticManifesto";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { STORAGE_KEY, useFinanceStore } from "@/lib/store";
import { computeDashboardMetrics, computeGstSummary } from "@/lib/finance";
import { formatINR, formatINRCompact } from "@/lib/format";
import { HeroWorkbench } from "./HeroWorkbench";
import { RoiCalculator } from "./RoiCalculator";
import { cn } from "@/lib/cn";

const ECOSYSTEM_STACK = [
  "TallyPrime XML",
  "Zoho Books",
  "GSTR-2B / GSTN",
  "HDFC Corporate",
  "ICICI Trade",
  "SAP Business One",
  "NEFT · RTGS · UPI",
];

const COMPARISON_ROWS = [
  {
    area: "GSTR-2B vs Purchase Register",
    manual: "Monthly VLOOKUPs; missed vendor filings slip past",
    sentient: "Flags missing/invalid GSTIN, held ITC, and Rule 37 risk live",
  },
  {
    area: "3-Way Match (PO + GRN + Bill)",
    manual: "Cross-checking emails and spreadsheets per bill",
    sentient: "Line-level rate & qty check only when both PO and GRN exist",
  },
  {
    area: "Invoices without a PO",
    manual: "Often guessed or booked blindly into expense ledgers",
    sentient: "Marked honestly as No PO / Unmatched with zero invented data",
  },
  {
    area: "TDS (194C / 194I / 194J)",
    manual: "Manual section lookup right before payout cutoff",
    sentient: "Category-wise threshold preview, net payout & CSV export",
  },
  {
    area: "Bank Reconciliation",
    manual: "Manual tick-off for TDS / rounding drifts & bank fees",
    sentient: "Scores exact % diff (e.g. 0.85%), suggests matches, 1-click post",
  },
  {
    area: "Maker-Checker Approvals",
    manual: "Scattered WhatsApp messages with no audit trail",
    sentient: "Editable threshold rules re-routing Auto / Manager / CFO",
  },
  {
    area: "TallyPrime Export",
    manual: "Re-typing approved vouchers and GST splits by hand",
    sentient: "1-click Purchase Voucher XML import file from live ledger",
  },
];

const ROLES = [
  {
    eyebrow: "Founder / CFO",
    title: "See cash, risk, and approvals in one glance",
    points: [
      "Live cash position net of vendor payouts & employee reimbursements",
      "Overdue receivables aging across Current, 1–30, 31–60, and 60+ days",
      "Adjust auto-approve and manager limits directly in Settings",
    ],
    href: "/dashboard",
    cta: "Open Dashboard",
  },
  {
    eyebrow: "Accounts Payable Lead",
    title: "Process vendor bills without chasing threads",
    points: [
      "Add bills manually without inventing missing PO/GSTIN fields",
      "Bulk approve compliant bills, schedule NEFT/RTGS, and mark paid",
      "Attach PO/GRN later to unlock 3-way matching with full audit log",
    ],
    href: "/payables",
    cta: "Open Payables",
  },
  {
    eyebrow: "CA / Statutory Auditor",
    title: "Close GST, TDS, and bank books accurately",
    points: [
      "Separate Eligible ITC vs Blocked (missing GSTIN) vs Held bills",
      "Check TDS section previews (194C / 194I / 194J) & export CSV",
      "Export TallyPrime-ready Purchase Voucher XML in one click",
    ],
    href: "/compliance",
    cta: "Open GST & TDS",
  },
];

const FAQS = [
  {
    q: "Does this connect to TallyPrime, Zoho Books, or real bank feeds?",
    a: "This interactive demo runs 100% locally inside your browser with zero backend setup so you can test workflows safely. It exports genuine TallyPrime Purchase Voucher XML files and CSV sheets today; production deployments connect via Tally XML bridges, ERP APIs, and corporate bank feeds.",
  },
  {
    q: "How does it handle invoices that don't have a PO or GRN?",
    a: "It never fabricates missing data. If you add an invoice manually without a PO, GSTIN, email, or description, those fields stay blank or marked 'No PO / Unmatched', no AI confidence score is invented, and 3-way matching only runs once both PO and GRN exist.",
  },
  {
    q: "Can we change approval thresholds and test policy routing?",
    a: "Yes — open Settings to edit the Auto-approve and Manager limits. Saving immediately re-evaluates pending AP invoices and employee expense claims across the Dashboard and Payables screens.",
  },
  {
    q: "Where is demo data stored, and how do I reset it?",
    a: "All edits persist only in your browser localStorage under key sd-finance-demo-v1. Nothing leaves your device. Use Settings → Reset demo data anytime to restore the original FY 2026-27 seed dataset.",
  },
  {
    q: "How are TDS sections and GSTR-2B statuses calculated?",
    a: "The Compliance screen computes live previews directly from your payables ledger using indicative Indian statutory thresholds (194I Rent, 194J Professional/Tech Services, 194C Freight) and GSTIN regex validation. Always confirm final tax applicability with your Chartered Accountant.",
  },
];

const SD_SUITES = [
  { name: "Finance & Accounting", active: true },
  { name: "Document Processing", active: false },
  { name: "HR & Payroll Ops", active: false },
  { name: "Procurement Suite", active: false },
  { name: "Sales & RevOps", active: false },
  { name: "Customer Operations", active: false },
];

export function LandingPage() {
  const pushToast = useFinanceStore((s) => s.pushToast);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const settings = useFinanceStore((s) => s.settings);

  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", company: "" });

  const metrics = computeDashboardMetrics({
    apInvoices,
    arInvoices,
    reconMatches,
    expenses,
    settings: { baseCashBalance: settings.baseCashBalance },
  });
  const gst = computeGstSummary(apInvoices, arInvoices);

  const modules = [
    {
      href: "/payables",
      title: "Accounts Payable",
      desc: "Manual or simulated capture, bulk approvals, payout scheduling, PO/GRN linking, CSV & Tally XML export.",
      icon: FileText,
      stat: `${metrics.apCount} bills · ${metrics.pendingApCount} pending`,
    },
    {
      href: "/receivables",
      title: "Accounts Receivable",
      desc: "Aging buckets, drafted Email/WhatsApp reminders, partial payment receipts, and sequential GST invoicing.",
      icon: ArrowDownLeft,
      stat: `${metrics.arCount} invoices · ${metrics.overdueArCount} overdue`,
    },
    {
      href: "/reconciliation",
      title: "Bank Reconciliation",
      desc: "Side-by-side HDFC statement matching with exact variance percentages, accept/reject, and Recon CSV export.",
      icon: GitCompareArrows,
      stat: `${metrics.matchRate}% matched (${metrics.matchedLines}/${metrics.totalReconLines})`,
    },
    {
      href: "/expenses",
      title: "Expense Management",
      desc: "Category policy caps, receipt checks, inline warning flags, reviewer notes, and reimbursement status.",
      icon: Receipt,
      stat: `${metrics.pendingExpenseCount} claims awaiting review`,
    },
    {
      href: "/compliance",
      title: "GST (GSTR-2B) & TDS",
      desc: "ITC eligibility breakdown, Rule 37 watch, 194C/194I/194J TDS register, CSV report, and TallyPrime XML export.",
      icon: Landmark,
      stat: `${formatINR(gst.eligibleItc)} eligible ITC`,
    },
    {
      href: "/reports",
      title: "Reports & MIS",
      desc: "Month, quarter, and FY P&L summary, output GST vs ITC, category spend chart, and downloadable MIS CSV.",
      icon: BarChart3,
      stat: settings.fyLabel,
    },
  ];

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        useFinanceStore.persist.rehydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactOpen(false);
    setContactForm({ name: "", email: "", company: "" });
    pushToast({
      title: "Demo request noted",
      description: "Simulated submission — no external email was sent.",
      tone: "success",
    });
  };

  return (
    <LenisProvider>
      <div className="relative min-h-screen bg-canvas text-ink overflow-x-clip">
        <ScrollProgressRail />

        {/* Sticky Navigation */}
        <header
          className={cn(
            "fixed inset-x-0 top-0 z-40 transition-colors duration-200",
            scrolled
              ? "border-b border-hairline bg-canvas/95 backdrop-blur-md"
              : "bg-transparent"
          )}
        >
          <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 sm:px-8">
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <BrandMark />
            </Link>

            <nav
              aria-label="Primary sections"
              className="hidden items-center gap-6 text-[13.5px] font-medium text-ink-secondary md:flex"
            >
              <a href="#modules" className="hover:text-ink transition-colors">
                Modules
              </a>
              <a href="#comparison" className="hover:text-ink transition-colors">
                Why Switch
              </a>
              <a href="#roi" className="hover:text-ink transition-colors">
                ROI Calculator
              </a>
              <a href="#roles" className="hover:text-ink transition-colors">
                For Teams
              </a>
              <a href="#faq" className="hover:text-ink transition-colors">
                FAQ
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => setContactOpen(true)}
              >
                Talk to SD
              </Button>
              <Link href="/dashboard">
                <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Open Demo
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section — Product-led with REAL working Month-End Workbench */}
        <section
          id="workbench"
          className="relative z-10 border-b border-hairline bg-canvas pb-16 pt-28 lg:pb-20 lg:pt-32"
        >
          <div
            aria-hidden="true"
            className="hero-grid pointer-events-none absolute inset-0 opacity-65"
          />

          <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              {/* Editorial Value Proposition */}
              <div className="space-y-6 lg:col-span-5">
                <p className="inline-flex items-center gap-2 rounded-pill border border-hairline-strong bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  Indian Finance Operations · {settings.fyLabel}
                </p>

                <h1 className="text-[40px] font-semibold leading-[1.08] tracking-[-0.032em] text-ink sm:text-[52px]">
                  Close the books.{" "}
                  <span className="font-display-italic font-normal text-accent">
                    Without the chase.
                  </span>
                </h1>

                <p className="max-w-lg text-[15.5px] leading-relaxed text-muted">
                  One working ledger for AP approvals, PO &amp; GRN 3-way matching,
                  GSTR-2B ITC checks, TDS register, bank reconciliation, and
                  TallyPrime XML export — built for Indian SMEs and CA firms.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/dashboard">
                    <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Open Full Workspace
                    </Button>
                  </Link>
                  <Link href="/compliance">
                    <Button variant="secondary" size="lg">
                      View GST &amp; TDS
                    </Button>
                  </Link>
                </div>

                <p className="text-xs text-muted">
                  No signup required · Runs 100% in your browser · Reset seed data anytime in Settings
                </p>

                {/* Live compact proof stats */}
                <div className="grid grid-cols-3 gap-4 border-t border-hairline pt-5">
                  <div>
                    <p className="text-[11px] font-medium text-muted">Cash Position</p>
                    <p className="mt-0.5 text-lg font-semibold text-ink tabular-nums" suppressHydrationWarning>
                      {formatINRCompact(metrics.cashPosition)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted">AP Pending</p>
                    <p className="mt-0.5 text-lg font-semibold text-ink tabular-nums" suppressHydrationWarning>
                      {metrics.pendingApCount} {metrics.pendingApCount === 1 ? "bill" : "bills"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted">Bank Matched</p>
                    <p className="mt-0.5 text-lg font-semibold text-accent tabular-nums" suppressHydrationWarning>
                      {metrics.matchRate}%
                    </p>
                  </div>
                </div>
              </div>

              {/* REAL Interactive Workbench (replaces 3D placeholder slabs) */}
              <div className="lg:col-span-7">
                <HeroWorkbench />
                <p className="mt-2.5 text-right text-[11px] text-muted">
                  Try approving a bill, accepting a bank match, or checking GST/TDS above — changes persist into the Dashboard.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Ecosystem & Connector Readiness Bar */}
        <section className="relative z-10 border-b border-hairline bg-surface py-6">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Built for the Indian finance stack
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
              {ECOSYSTEM_STACK.map((name) => (
                <span
                  key={name}
                  className="text-[13px] font-semibold tracking-[-0.01em] text-ink-secondary/80"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Live Metrics Parity Strip — matches Dashboard KPIs */}
        <section className="relative z-10 mx-auto max-w-[1280px] px-5 pt-16 sm:px-8">
          <div className="grid grid-cols-2 overflow-hidden rounded-[18px] border border-hairline-strong bg-surface divide-y divide-hairline lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {[
              {
                label: "Payables Tracked",
                value: `${metrics.apCount}`,
                sub: `${metrics.pendingApCount} awaiting approval`,
                href: "/payables",
              },
              {
                label: "Receivables Tracked",
                value: `${metrics.arCount}`,
                sub: `${metrics.overdueArCount} overdue accounts`,
                href: "/receivables",
              },
              {
                label: "Bank Auto-Match Rate",
                value: `${metrics.matchRate}%`,
                sub: `${metrics.matchedLines} of ${metrics.totalReconLines} HDFC lines`,
                href: "/reconciliation",
              },
              {
                label: "Net GST Payable",
                value: formatINR(gst.netGstPayable),
                sub: `Eligible ${formatINR(gst.eligibleItc)} · Held ${formatINR(gst.heldItc)} · Blocked ${formatINR(gst.blockedItc)}`,
                href: "/compliance",
              },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="group p-6 transition-colors hover:bg-canvas/70"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {item.label}
                </p>
                <p
                  suppressHydrationWarning
                  className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink tabular-nums group-hover:text-accent transition-colors"
                >
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-muted tabular-nums" suppressHydrationWarning>
                  {item.sub}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Working Modules — Clean Architectural Grid */}
        <section
          id="modules"
          className="scroll-mt-24 relative z-10 mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24"
        >
          <div className="flex flex-col gap-4 border-b border-hairline pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                Interactive Modules
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[40px] sm:leading-[1.12]">
                Every core workflow,{" "}
                <span className="font-display-italic font-normal text-accent">
                  actually working.
                </span>
              </h2>
              <p className="mt-2.5 text-sm text-muted sm:text-[15px]">
                No static mockups. Add bills without PO, reconcile bank drifts, preview TDS u/s 194C/194I/194J, export TallyPrime XML, and watch every counter stay in sync.
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Launch Dashboard
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {modules.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <ScrollReveal key={mod.title} delay={idx * 0.03}>
                  <Link
                    href={mod.href}
                    className="group flex h-full flex-col justify-between rounded-[18px] border border-hairline bg-surface p-6 transition-all hover:border-accent-border hover:shadow-card"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-[11px] border border-hairline bg-canvas text-accent transition-colors group-hover:border-accent-border group-hover:bg-accent-soft">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span
                          suppressHydrationWarning
                          className="rounded-pill border border-hairline bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums"
                        >
                          {mod.stat}
                        </span>
                      </div>
                      <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                        {mod.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">
                        {mod.desc}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                      Open module
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* Comparison Table: Manual Excel/WhatsApp vs Sentient */}
        <section
          id="comparison"
          className="scroll-mt-24 relative z-10 border-y border-hairline bg-surface py-20 lg:py-24"
        >
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                Why Finance Teams Switch
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[40px] sm:leading-[1.12]">
                Excel &amp; WhatsApp vs{" "}
                <span className="font-display-italic font-normal text-accent">
                  a controlled close.
                </span>
              </h2>
            </div>

            <div className="mt-10 overflow-hidden rounded-[18px] border border-hairline-strong bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      <th className="w-[28%] px-6 py-4">Workflow</th>
                      <th className="w-[34%] px-6 py-4">Spreadsheets &amp; Email</th>
                      <th className="w-[38%] bg-accent-soft/60 px-6 py-4 text-accent">
                        Sentient Finance Suite
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.area} className="hover:bg-canvas/45 transition-colors">
                        <td className="px-6 py-4 font-semibold text-ink">
                          {row.area}
                        </td>
                        <td className="px-6 py-4 text-muted">
                          <span className="flex items-start gap-2">
                            <Minus className="mt-1 h-3.5 w-3.5 shrink-0 text-subtle" />
                            <span>{row.manual}</span>
                          </span>
                        </td>
                        <td className="bg-accent-soft/25 px-6 py-4 text-ink font-medium">
                          <span className="flex items-start gap-2">
                            <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
                            <span>{row.sentient}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive ROI Calculator */}
        <section
          id="roi"
          className="scroll-mt-24 relative z-10 mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24"
        >
          <RoiCalculator />
        </section>

        {/* Editorial Kinetic Manifesto */}
        <KineticManifesto />

        {/* Role Views */}
        <section
          id="roles"
          className="scroll-mt-24 relative z-10 mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Built For Every Seat
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[40px] sm:leading-[1.12]">
              One ledger, three{" "}
              <span className="font-display-italic font-normal text-accent">
                clear views.
              </span>
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {ROLES.map((role, i) => (
              <ScrollReveal key={role.eyebrow} delay={i * 0.05}>
                <div className="flex h-full flex-col justify-between rounded-[18px] border border-hairline bg-surface p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                        {role.eyebrow}
                      </span>
                      <span className="font-display-italic text-xl text-subtle tabular-nums">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold leading-snug text-ink">
                      {role.title}
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-muted">
                      {role.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={role.href}
                    className="mt-6 inline-flex items-center gap-1.5 border-t border-hairline pt-4 text-xs font-semibold text-accent hover:underline"
                  >
                    {role.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* Security & Local Demo Transparency */}
        <section className="relative z-10 border-y border-hairline bg-surface py-16">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-hairline bg-canvas text-accent">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">Browser-Local Sandbox</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Demo data persists only in localStorage (<code className="rounded bg-canvas px-1 py-0.5 text-ink">sd-finance-demo-v1</code>). No external banking, payment, or AI API calls.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-hairline bg-canvas text-accent">
                  <FileCode2 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">Real TallyPrime XML &amp; CSV</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Export valid Tally Purchase Voucher XML, AP/AR ledgers, TDS summaries, reconciliation match sheets, and MIS packs directly from live state.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-hairline bg-canvas text-accent">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">Production Controls Ready</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Maker-checker thresholds, full voucher audit logs, GSTIN validation, and role-based approval design aligned for SOC 2 &amp; ISO 27001 deployments.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="scroll-mt-24 relative z-10 mx-auto max-w-[820px] px-5 py-20 sm:px-8"
        >
          <div className="mb-10 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              FAQ
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">
              Straight answers
            </h2>
          </div>
          <div className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-ink hover:bg-canvas/50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted transition-transform duration-200",
                        open && "rotate-180 text-accent"
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 text-sm leading-relaxed text-muted">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clean High-Contrast Final CTA */}
        <section className="relative z-10 mx-auto max-w-[1280px] px-5 pb-20 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[22px] bg-ink px-8 py-12 text-white sm:px-12 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-border">
                <ShieldCheck className="h-3.5 w-3.5" /> Zero-Setup Interactive Demo
              </p>
              <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] sm:text-[38px] sm:leading-[1.12]">
                Test the full close cycle{" "}
                <span className="font-display-italic font-normal text-amber-border">
                  right now.
                </span>
              </h2>
              <p className="mt-2 text-sm text-white/75">
                Add a vendor invoice without a PO, approve it, check blocked ITC in GSTR-2B, reconcile HDFC lines, and export TallyPrime XML.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/dashboard">
                <Button
                  variant="secondary"
                  size="lg"
                  className="bg-white text-ink hover:bg-canvas border-white"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Open Full Workspace
                </Button>
              </Link>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="h-12 rounded-[14px] border border-white/25 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                Book a walkthrough
              </button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="relative z-10 border-t border-hairline bg-surface">
          <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="space-y-3 md:col-span-5">
                <BrandMark />
                <p className="max-w-sm text-xs leading-relaxed text-muted">
                  Interactive sales demo for the Finance &amp; Accounting Solutions suite. All records are simulated locally in your browser with zero backend dependencies.
                </p>
              </div>
              <div className="md:col-span-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                  SD Solution Suites
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2 text-xs">
                  {SD_SUITES.map((s) => (
                    <li key={s.name}>
                      {s.active ? (
                        <Link
                          href="/dashboard"
                          className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                          {s.name} (Active Demo)
                        </Link>
                      ) : (
                        <span className="inline-flex cursor-default items-center gap-2 text-subtle select-none">
                          <span>{s.name}</span>
                          <span className="rounded border border-hairline bg-canvas px-1.5 py-px text-[10px] font-medium text-muted">
                            Planned
                          </span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="md:col-span-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                  Workspace Links
                </p>
                <ul className="mt-3 space-y-2 text-xs text-muted">
                  <li><Link href="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link></li>
                  <li><Link href="/payables" className="hover:text-ink transition-colors">Payables (AP)</Link></li>
                  <li><Link href="/receivables" className="hover:text-ink transition-colors">Receivables (AR)</Link></li>
                  <li><Link href="/reconciliation" className="hover:text-ink transition-colors">Reconciliation</Link></li>
                  <li><Link href="/compliance" className="hover:text-ink transition-colors">GST &amp; TDS Compliance</Link></li>
                  <li><Link href="/reports" className="hover:text-ink transition-colors">Reports &amp; MIS</Link></li>
                </ul>
              </div>
            </div>
            <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-hairline pt-6 text-[11px] text-subtle sm:flex-row sm:items-center">
              <p>© 2026 Sentient Digital Pvt. Ltd. — Interactive Demo Environment</p>
              <p>Zero backend · No real bank, payment, or AI API connections.</p>
            </div>
          </div>
        </footer>

        {/* Talk to SD Modal */}
        <Modal
          open={contactOpen}
          onClose={() => setContactOpen(false)}
          title="Talk to Sentient Digital"
          description="Leave your details for a custom finance automation walkthrough (simulated in demo)."
          maxWidth="sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setContactOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="sd-contact-form"
                leftIcon={<Send className="h-3.5 w-3.5" />}
              >
                Request demo
              </Button>
            </>
          }
        >
          <form id="sd-contact-form" onSubmit={handleContactSubmit} className="space-y-3">
            <Input
              label="Full name"
              required
              value={contactForm.name}
              onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              placeholder="Your name"
            />
            <Input
              label="Work email"
              type="email"
              required
              value={contactForm.email}
              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              placeholder="name@company.in"
            />
            <Input
              label="Company"
              value={contactForm.company}
              onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
              placeholder="Company Pvt. Ltd."
            />
          </form>
        </Modal>

        <ToastViewport />
      </div>
    </LenisProvider>
  );
}
