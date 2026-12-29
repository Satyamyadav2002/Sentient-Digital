"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  ArrowDownLeft,
  GitCompareArrows,
  Receipt,
  Landmark,
  BarChart3,
  Building2,
  Briefcase,
  Store,
  Sparkles,
  ShieldCheck,
  Clock,
  Send,
  Zap,
  Check,
  AlertTriangle,
} from "lucide-react";
import { BrandMark } from "@/components/organisms/Sidebar";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/atoms/Modal";
import { ProgressBar } from "@/components/atoms/ProgressBar";
import { ToastViewport } from "@/components/molecules/Toast";
import { useFinanceStore } from "@/lib/store";
import { tokens } from "@/lib/tokens";
import { formatINRCompact } from "@/lib/format";
import { HeroFallback } from "./HeroFallback";
import { TiltCard } from "./TiltCard";
import { cn } from "@/lib/cn";

const Hero3DCanvas = dynamic(() => import("./Hero3DCanvas"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

const MARQUEE_ITEMS = [
  "Invoice Capture",
  "3-Way PO Match",
  "Bank Reconciliation",
  "GST & ITC Validation",
  "AR Collections",
  "Expense Policies",
  "Approval Routing",
  "Live MIS & P&L",
  "Vendor Payments",
  "Audit Trails",
];

const STEPS = [
  {
    num: "01",
    title: "Capture",
    desc: "Drop vendor PDFs or forward billing emails. Fields, GST splits, and line items extract with confidence scores.",
  },
  {
    num: "02",
    title: "Match & validate",
    desc: "Automated 3-way checks compare PO vs GRN vs Invoice while scanning GSTIN format, totals, and duplicates.",
  },
  {
    num: "03",
    title: "Approve",
    desc: "Amount-based routing pushes bills and claims to Auto, Manager, or Finance Head with zero email chase.",
  },
  {
    num: "04",
    title: "Pay & reconcile",
    desc: "Schedule NEFT/RTGS payouts, chase overdue receivables, and auto-match bank feeds straight into live MIS.",
  },
];

const MODULES = [
  {
    href: "/payables",
    title: "Accounts Payable",
    desc: "Simulated AI capture, 3-way PO matching, bulk approvals, payout scheduling, and CSV export.",
    icon: FileText,
    metric: "10 live bills",
    badgeTone: "accent" as const,
    iconBg: "bg-gradient-to-br from-accent to-violet text-white shadow-indigo-glow",
    cardBg: "from-accent-soft/65 via-surface to-violet-soft/45 border-accent-border/75 hover:border-violet",
    linkColor: "text-accent",
    tint: "from-accent/20 to-transparent",
  },
  {
    href: "/receivables",
    title: "Accounts Receivable",
    desc: "Aging buckets, drafted Email/WhatsApp reminders, partial receipts, and GST-ready invoicing.",
    icon: ArrowDownLeft,
    metric: "4 aging buckets",
    badgeTone: "cyan" as const,
    iconBg: "bg-gradient-to-br from-cyan to-teal text-white shadow-sm",
    cardBg: "from-cyan-soft/70 via-surface to-teal-soft/50 border-cyan-border/80 hover:border-cyan",
    linkColor: "text-teal",
    tint: "from-cyan/20 to-transparent",
  },
  {
    href: "/reconciliation",
    title: "Bank Reconciliation",
    desc: "Two-column bank vs books matching with confidence scores, suggestions, and exception entries.",
    icon: GitCompareArrows,
    metric: "92% match demo",
    badgeTone: "success" as const,
    iconBg: "bg-gradient-to-br from-success to-teal text-white shadow-sm",
    cardBg: "from-success-soft/70 via-surface to-teal-soft/45 border-success-border/80 hover:border-success",
    linkColor: "text-success-dark",
    tint: "from-success/20 to-transparent",
  },
  {
    href: "/expenses",
    title: "Expense Management",
    desc: "Receipt checks, live category policy caps, inline warnings, and reimbursement tracking.",
    icon: Receipt,
    metric: "Policy-guarded",
    badgeTone: "warning" as const,
    iconBg: "bg-gradient-to-br from-warning to-rose text-white shadow-sm",
    cardBg: "from-warning-soft/75 via-surface to-rose-soft/40 border-warning-border/85 hover:border-warning",
    linkColor: "text-warning-dark",
    tint: "from-warning/25 to-transparent",
  },
  {
    href: "/reports",
    title: "GST & Compliance",
    desc: "Live output GST, GSTR-2B input credit, net payable summary, and statutory validation rules.",
    icon: Landmark,
    metric: "FY 2026-27",
    badgeTone: "violet" as const,
    iconBg: "bg-gradient-to-br from-violet to-rose text-white shadow-sm",
    cardBg: "from-violet-soft/75 via-surface to-rose-soft/40 border-violet-border/80 hover:border-violet",
    linkColor: "text-violet",
    tint: "from-violet/20 to-transparent",
  },
  {
    href: "/reports",
    title: "MIS & Reporting",
    desc: "Interactive P&L, category spend donut, cashflow trends, period switcher, and downloadable packs.",
    icon: BarChart3,
    metric: "Real-time pack",
    badgeTone: "rose" as const,
    iconBg: "bg-gradient-to-br from-rose to-violet text-white shadow-sm",
    cardBg: "from-rose-soft/70 via-surface to-accent-soft/45 border-rose-border/80 hover:border-rose",
    linkColor: "text-rose",
    tint: "from-rose/20 to-transparent",
  },
];

const STEP_STYLES = [
  { numBg: "bg-gradient-to-br from-accent to-violet border-accent text-white shadow-indigo-glow", border: "hover:border-accent-border" },
  { numBg: "bg-gradient-to-br from-cyan to-teal border-cyan text-white shadow-sm", border: "hover:border-cyan-border" },
  { numBg: "bg-gradient-to-br from-violet to-rose border-violet text-white shadow-sm", border: "hover:border-violet-border" },
  { numBg: "bg-gradient-to-br from-success to-teal border-success text-white shadow-sm", border: "hover:border-success-border" },
];

const USE_CASE_STYLES = [
  { icon: "bg-gradient-to-br from-accent to-violet text-white shadow-indigo-glow", bg: "from-accent-soft/55 via-surface to-violet-soft/45 border-accent-border/75" },
  { icon: "bg-gradient-to-br from-success to-teal text-white shadow-sm", bg: "from-success-soft/60 via-surface to-cyan-soft/45 border-success-border/75" },
  { icon: "bg-gradient-to-br from-warning to-rose text-white shadow-sm", bg: "from-warning-soft/65 via-surface to-rose-soft/45 border-warning-border/80" },
];

const USE_CASES = [
  {
    icon: Building2,
    title: "SME finance teams",
    desc: "Replace scattered Excel trackers and WhatsApp approvals with a single month-end cockpit that closes 3 days faster.",
    points: ["Auto-approve small recurring bills", "Live cashflow & aging visibility"],
  },
  {
    icon: Briefcase,
    title: "CA & advisory firms",
    desc: "Standardize client invoice capture, GSTIN checks, and bank reconciliation exceptions before statutory filing deadlines.",
    points: ["Clean audit trail per invoice", "One-click MIS & GST packs"],
  },
  {
    icon: Store,
    title: "Multi-branch businesses",
    desc: "Enforce spend limits and manager approval hierarchies across hubs without slowing down urgent vendor payouts.",
    points: ["Editable threshold policies", "Exception-only review queue"],
  },
];

const FAQS = [
  {
    q: "Does this connect to Tally, Zoho Books, or SAP?",
    a: "This interactive demo uses local browser mock data with zero backend setup. In production deployments, Sentient Digital integrates via Tally XML/connectors, Zoho Books APIs, and ERP webhooks.",
  },
  {
    q: "How do bank feeds and auto-reconciliation work?",
    a: "You can upload bank CSV/MT940 statements or connect supported corporate banking APIs. Our engine scores amount proximity, settlement date drift, and UTR/counterparty similarity to auto-match or suggest pairs.",
  },
  {
    q: "Can we customize approval thresholds and expense limits?",
    a: "Yes — try it right now in the Settings screen of this demo. Changing thresholds immediately re-routes pending invoices and claims between Auto, Manager, and Finance Head levels.",
  },
  {
    q: "Is any real financial data sent to a server in this demo?",
    a: "Never. Everything runs 100% inside your browser and persists only in localStorage (key: sd-finance-demo-v1). You can restore the seed dataset anytime from Settings.",
  },
  {
    q: "How is the production suite priced?",
    a: "Pricing scales by monthly invoice volume and entity count with zero per-approver seat penalties. Use 'Talk to SD' above for a tailored walkthrough and quote.",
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

function AnimatedCounter({
  end,
  suffix = "",
  prefix = "",
}: {
  end: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t0 = performance.now();
    const dur = 900;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      setVal(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, end]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {val}
      {suffix}
    </span>
  );
}

export function LandingPage() {
  const pushToast = useFinanceStore((s) => s.pushToast);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const baseCash = useFinanceStore((s) => s.settings.baseCashBalance);

  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroVisible, setHeroVisible] = useState(true);
  const [use3D, setUse3D] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", company: "" });
  const [magOffset, setMagOffset] = useState({ x: 0, y: 0 });

  const heroRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const [stepsProgress, setStepsProgress] = useState(0);

  const liveCash =
    baseCash +
    arInvoices.reduce((s, i) => s + i.paidAmount, 0) -
    apInvoices.filter((i) => i.status === "Paid").reduce((s, i) => s + i.totalAmount, 0);
  const pendingCount = apInvoices.filter(
    (i) => i.status === "Pending Approval" || i.status === "Captured"
  ).length;
  const matchedLines = reconMatches.filter(
    (m) => m.status === "auto-matched" || m.status === "accepted"
  ).length;
  const matchRate = Math.round((matchedLines / (reconMatches.length || 1)) * 100);

  useEffect(() => {
    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      setUse3D(true);
    }

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const heroH = heroRef.current?.offsetHeight || 700;
      setScrollProgress(Math.min(1, y / heroH));
      setHeroVisible(y < heroH + 160);

      if (stepsRef.current) {
        const rect = stepsRef.current.getBoundingClientRect();
        const viewH = window.innerHeight;
        const p = (viewH * 0.72 - rect.top) / (rect.height * 0.9);
        setStepsProgress(Math.max(0, Math.min(1, p)));
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleMagneticMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.2;
    setMagOffset({ x, y });
  };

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
    <div className="relative min-h-screen bg-canvas text-ink overflow-x-clip">
      {/* Subtle grain texture */}
      <div
        aria-hidden="true"
        className="grain-overlay pointer-events-none fixed inset-0 z-[1]"
      />

      {/* Sticky Top Nav */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-all duration-300",
          scrolled
            ? "border-b border-hairline/90 bg-canvas/80 backdrop-blur-xl shadow-xs"
            : "bg-transparent"
        )}
      >
        <div className="mx-auto flex h-[74px] max-w-[1280px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-1 rounded-pill border border-hairline/80 bg-surface/75 px-2 py-1.5 text-[13.5px] font-medium text-ink-secondary shadow-xs backdrop-blur-md md:flex">
            <a href="#solutions" className="rounded-pill px-3.5 py-1 hover:bg-surface-subtle hover:text-ink transition-colors">
              Solutions
            </a>
            <a href="#how-it-works" className="rounded-pill px-3.5 py-1 hover:bg-surface-subtle hover:text-ink transition-colors">
              How it works
            </a>
            <a href="#use-cases" className="rounded-pill px-3.5 py-1 hover:bg-surface-subtle hover:text-ink transition-colors">
              Use cases
            </a>
            <a href="#faq" className="rounded-pill px-3.5 py-1 hover:bg-surface-subtle hover:text-ink transition-colors">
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
                Launch Live Demo
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="hero-mesh relative z-10 overflow-hidden pb-16 pt-28 lg:pb-20 lg:pt-32"
      >
        {/* Architectural fading hairline grid */}
        <div
          aria-hidden="true"
          className="hero-grid pointer-events-none absolute inset-0"
        />
        {/* Luminous light pools */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-[12%] h-[460px] w-[460px] rounded-full bg-violet/18 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[2%] top-6 h-[420px] w-[420px] rounded-full bg-cyan/20 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[40%] h-[300px] w-[380px] rounded-full bg-rose/12 blur-[100px]"
        />

        <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Copy Column */}
            <div className="space-y-6 lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 rounded-pill border border-violet-border bg-surface/90 p-1 pr-3.5 shadow-xs backdrop-blur-md"
              >
                <span className="inline-flex items-center gap-1 rounded-pill bg-gradient-to-r from-accent via-violet to-rose px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                  <Zap className="h-3 w-3" />
                  LIVE
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Finance & Accounting Solutions · FY 2026-27
                </span>
              </motion.div>

              <h1 className="text-[44px] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[58px] lg:text-[66px]">
                {["Close", "the", "books."].map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.08 * idx,
                      duration: 0.5,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="mr-3 inline-block"
                  >
                    {word}
                  </motion.span>
                ))}
                <br />
                <motion.span
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.28,
                    duration: 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative inline-block font-display-italic font-normal tracking-[-0.01em] text-gradient"
                >
                  Without the chase.
                  <motion.svg
                    viewBox="0 0 340 20"
                    className="absolute -bottom-1.5 left-0 w-full"
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="hero-ul" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={tokens.colors.indigo} />
                        <stop offset="50%" stopColor={tokens.colors.rose} />
                        <stop offset="100%" stopColor={tokens.colors.cyan} />
                      </linearGradient>
                    </defs>
                    <motion.path
                      d="M3 14C86 4 232 2 337 12"
                      stroke="url(#hero-ul)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.92 }}
                      transition={{ delay: 0.65, duration: 0.85, ease: "easeOut" }}
                    />
                  </motion.svg>
                </motion.span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="max-w-xl text-[15.5px] leading-relaxed text-muted sm:text-lg"
              >
                Step into a finance team&apos;s month-end on autopilot in under 60
                seconds — vendor bills captured and 3-way matched, approvals routed,
                bank statements reconciled, receivables chased, and MIS updated live.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="flex flex-wrap items-center gap-3.5 pt-1"
              >
                <Link
                  href="/dashboard"
                  onMouseMove={handleMagneticMove}
                  onMouseLeave={() => setMagOffset({ x: 0, y: 0 })}
                  style={{
                    transform: `translate(${magOffset.x}px, ${magOffset.y}px)`,
                  }}
                  className="inline-block transition-transform duration-150"
                >
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Try the live demo
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="secondary" size="lg">
                    See how it works
                  </Button>
                </a>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.65, duration: 0.5 }}
                className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-3 text-xs font-medium text-muted"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <strong className="font-semibold text-ink">92%</strong> auto-match rate
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-accent" />
                  <strong className="font-semibold text-ink">3 days</strong> faster close
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-cyan" />
                  <strong className="font-semibold text-ink">70%</strong> less manual entry
                </span>
              </motion.div>
            </div>

            {/* 3D Visual Column */}
            <div className="relative h-[390px] sm:h-[450px] lg:col-span-6 lg:h-[520px]">
              <div className="h-full w-full">
                {use3D ? (
                  <Hero3DCanvas
                    scrollProgress={scrollProgress}
                    paused={!heroVisible}
                  />
                ) : (
                  <HeroFallback />
                )}
              </div>

              {/* Orbiting glass chips */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="glass-chip pointer-events-none absolute left-1 top-10 flex items-center gap-1.5 rounded-pill border border-success-border/90 px-3.5 py-2 text-xs font-semibold text-success-dark sm:left-4"
              >
                <span className="h-2 w-2 rounded-pill bg-success" />
                Approved ✓
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                className="glass-chip pointer-events-none absolute right-2 top-14 flex items-center gap-1.5 rounded-pill border border-accent-border/90 px-3.5 py-2 text-xs font-semibold text-accent sm:right-6"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Matched 98%
              </motion.div>

              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 5.6, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
                className="glass-chip pointer-events-none absolute bottom-16 left-2 rounded-[18px] border border-hairline px-4 py-2.5 sm:left-6"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Extracted Total
                </p>
                <p className="mt-0.5 text-base font-bold tracking-tight text-ink tabular-nums">
                  ₹1,24,500
                </p>
              </motion.div>

              <motion.div
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                className="glass-chip pointer-events-none absolute bottom-10 right-2 flex items-center gap-1.5 rounded-pill border border-warning-border/90 px-3.5 py-2 text-xs font-semibold text-warning-dark sm:right-6"
              >
                <Clock className="h-3.5 w-3.5" />
                Due in 3 days
              </motion.div>
            </div>
          </div>

          {/* Colorful Live Demo State Preview Dock */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mt-14 grid grid-cols-2 gap-3 rounded-[26px] border border-violet-border/70 bg-surface/85 p-3 shadow-lift backdrop-blur-md card-bevel lg:grid-cols-4"
          >
            <Link
              href="/dashboard"
              className="group rounded-[18px] border border-accent-border/70 bg-gradient-to-br from-accent-soft/80 to-violet-soft/60 p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent">
                Live Cash Position
              </p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xl font-bold tracking-tight text-ink tabular-nums">
                  {formatINRCompact(liveCash)}
                </p>
                <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
            <Link
              href="/payables"
              className="group rounded-[18px] border border-warning-border/80 bg-gradient-to-br from-warning-soft/85 to-rose-soft/50 p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-warning-dark">
                AP Pending Approval
              </p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xl font-bold tracking-tight text-ink tabular-nums">
                  {pendingCount} bills
                </p>
                <ArrowRight className="h-4 w-4 text-warning-dark transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
            <Link
              href="/reconciliation"
              className="group rounded-[18px] border border-success-border/80 bg-gradient-to-br from-success-soft/85 to-teal-soft/60 p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-success-dark">
                Bank Auto-Match
              </p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xl font-bold tracking-tight text-ink tabular-nums">
                  {matchRate}% matched
                </p>
                <ArrowRight className="h-4 w-4 text-success-dark transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
            <Link
              href="/reports"
              className="group rounded-[18px] border border-cyan-border/80 bg-gradient-to-br from-cyan-soft/85 to-violet-soft/55 p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-teal">
                GST & MIS Pack
              </p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xl font-bold tracking-tight text-gradient">
                  FY 2026-27
                </p>
                <ArrowRight className="h-4 w-4 text-teal transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Marquee strip with edge fade mask */}
      <div className="marquee-mask relative z-10 overflow-hidden border-y border-hairline bg-surface py-4">
        <div className="marquee-track flex w-max animate-marquee items-center gap-10 whitespace-nowrap">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="inline-flex items-center gap-10 text-[13.5px] font-medium tracking-[-0.01em] text-ink-secondary"
            >
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-pill bg-gradient-to-r from-accent to-cyan" />
                {item}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* How it works — 4 steps with scroll-drawn progress beam */}
      <section
        id="how-it-works"
        ref={stepsRef}
        className="relative z-10 mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:py-28"
      >
        <div className="max-w-2xl space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            How it works
          </p>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[42px] sm:leading-[1.1]">
            Four steps from inbox to{" "}
            <span className="font-display-italic font-normal text-accent">
              closed books.
            </span>
          </h2>
          <p className="text-sm text-muted sm:text-base">
            Every workflow runs seamlessly in one shared ledger — zero manual re-keying between spreadsheets.
          </p>
        </div>

        <div className="relative mt-14">
          <div className="absolute left-4 right-4 top-6 hidden h-[3px] rounded-pill bg-hairline lg:block">
            <div
              className="h-full rounded-pill bg-gradient-to-r from-accent via-cyan via-50% to-success transition-all duration-200"
              style={{ width: `${Math.round(stepsProgress * 100)}%` }}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => {
              const lit = stepsProgress >= i * 0.24;
              const style = STEP_STYLES[i % STEP_STYLES.length];
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ delay: i * 0.08, duration: 0.45 }}
                  className="group relative pt-2 lg:pt-14"
                >
                  <span
                    className={cn(
                      "mb-4 inline-flex h-12 w-12 items-center justify-center rounded-pill border-2 text-xs font-bold tabular-nums transition-all duration-300 lg:absolute lg:top-0",
                      lit ? cn(style.numBg, "scale-105") : "border-hairline-strong bg-surface text-muted"
                    )}
                  >
                    {step.num}
                  </span>
                  <div
                    className={cn(
                      "h-full rounded-[20px] border border-hairline bg-surface p-5 card-bevel transition-all group-hover:-translate-y-1 group-hover:shadow-lift",
                      style.border
                    )}
                  >
                    <h3 className="text-lg font-semibold tracking-[-0.015em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solution Modules Grid */}
      <section
        id="solutions"
        className="relative z-10 border-y border-hairline bg-surface/65 py-20 lg:py-28"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                Solution modules
              </p>
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[42px] sm:leading-[1.1]">
                Every finance workflow,{" "}
                <span className="font-display-italic font-normal text-accent">
                  ready to click.
                </span>
              </h2>
            </div>
            <Link href="/dashboard">
              <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Open full suite
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link key={mod.title} href={mod.href} className="group block h-full">
                  <TiltCard
                    className={cn(
                      "h-full rounded-card border bg-gradient-to-br p-6 card-bevel transition-colors hover:shadow-lift",
                      mod.cardBg
                    )}
                  >
                    <div
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br opacity-80 blur-2xl",
                        mod.tint
                      )}
                    />
                    <div className="relative flex h-full flex-col justify-between gap-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "flex h-12 w-12 items-center justify-center rounded-[14px] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3",
                              mod.iconBg
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <Badge tone={mod.badgeTone}>{mod.metric}</Badge>
                        </div>
                        <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.015em] text-ink">
                          {mod.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary/85">
                          {mod.desc}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs font-semibold",
                          mod.linkColor
                        )}
                      >
                        Explore module
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </TiltCard>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Splits with Rich UI Mocks */}
      <section className="relative z-10 mx-auto max-w-[1280px] space-y-24 px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Badge tone="accent">Payables Automation</Badge>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[38px] sm:leading-[1.12]">
              Zero guesswork in{" "}
              <span className="font-display-italic font-normal text-accent">
                3-way matching.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              Every vendor bill is checked against PO rate cards, GRN quantities,
              statutory GSTIN format, and duplicate invoice numbers before it ever
              reaches an approver&apos;s inbox.
            </p>
            <ul className="space-y-2 pt-1 text-xs font-medium text-ink-secondary">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-success" /> Instant line-level variance flagging
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-success" /> Automatic CGST / SGST arithmetic checks
              </li>
            </ul>
            <div className="pt-2">
              <Link href="/invoices/ap-103">
                <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Inspect variance example
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[26px] border border-hairline bg-gradient-to-br from-surface via-surface to-warning-soft/35 p-6 shadow-lift card-bevel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
                <div>
                  <p className="text-[15px] font-semibold text-ink">Delhivery Supply Chain Ltd</p>
                  <p className="text-xs text-muted tabular-nums">DEL-FRT-4491 · PO-26-398 · GSTIN 07AABCD7190P1Z9</p>
                </div>
                <Badge tone="warning" dot>
                  <AlertTriangle className="h-3 w-3" /> Variance flagged
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-[14px] border border-hairline bg-canvas p-3.5">
                  <p className="text-muted">PO Rate Card</p>
                  <p className="mt-1 text-base font-semibold text-ink tabular-nums">₹12,000</p>
                </div>
                <div className="rounded-[14px] border border-warning-border bg-warning-soft p-3.5">
                  <p className="text-warning-dark font-medium">Vendor Billed</p>
                  <p className="mt-1 text-base font-semibold text-danger-dark tabular-nums">₹16,000</p>
                </div>
                <div className="rounded-[14px] border border-danger-border/70 bg-danger-soft/55 p-3.5">
                  <p className="text-danger-dark font-medium">Variance Delta</p>
                  <p className="mt-1 text-base font-semibold text-danger-dark tabular-nums">+₹4,000</p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-[12px] border border-success-border/70 bg-success-soft/45 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-ink">Line 1: Surface freight cartons (40 units)</span>
                <span className="font-semibold text-success-dark">Matched ₹0 diff</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-[26px] border border-hairline bg-gradient-to-br from-surface via-surface to-accent-soft/45 p-6 shadow-lift card-bevel">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center mx-auto sm:mx-0">
                  <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke={tokens.colors.hairline} strokeWidth="9" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke={tokens.colors.indigo}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 * (1 - Math.max(0.67, matchRate / 100))}
                    />
                  </svg>
                  <span className="absolute text-2xl font-bold text-ink tabular-nums">
                    {matchRate}%
                  </span>
                </div>
                <div className="flex-1 space-y-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold text-ink">HDFC Statement Auto-Match</p>
                    <Badge tone="success">Live</Badge>
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between">
                      <span className="font-medium text-ink">Auto-matched pairs</span>
                      <span className="font-semibold text-success-dark tabular-nums">98% avg conf</span>
                    </div>
                    <ProgressBar value={67} tone="success" />
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between">
                      <span className="font-medium text-ink">Suggested TDS / drift matches</span>
                      <span className="font-semibold text-warning-dark tabular-nums">79% avg conf</span>
                    </div>
                    <ProgressBar value={17} tone="warning" />
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between">
                      <span className="font-medium text-ink">Exceptions needing entry</span>
                      <span className="font-semibold text-danger-dark tabular-nums">1-click post</span>
                    </div>
                    <ProgressBar value={16} tone="danger" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
            <Badge tone="cyan">Reconciliation Engine</Badge>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[38px] sm:leading-[1.12]">
              Bank feeds matched{" "}
              <span className="font-display-italic font-normal text-accent">
                while you sleep.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              Accept high-confidence TDS and rounding matches in one click, post manual
              journal entries for bank charges, and watch your reconciliation ring climb
              to 100%.
            </p>
            <div className="pt-2">
              <Link href="/reconciliation">
                <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Try reconciliation screen
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Colorful Light-theme editorial Metrics Band */}
      <section className="relative z-10 mx-auto max-w-[1280px] px-5 pb-20 sm:px-8">
        <div className="rounded-[28px] border border-violet-border/80 bg-gradient-to-r from-accent-soft/85 via-violet-soft/75 to-cyan-soft/85 px-6 py-12 shadow-card card-bevel sm:px-10">
          <div className="grid grid-cols-2 gap-8 divide-hairline lg:grid-cols-4 lg:divide-x">
            {[
              { value: 92, suffix: "%", label: "Auto-match accuracy", color: "text-accent" },
              { value: 3, suffix: "x", label: "Faster approval cycles", color: "text-violet" },
              { value: 70, suffix: "%", label: "Less manual data entry", color: "text-teal" },
              { value: 100, suffix: "%", label: "Browser-local zero setup", color: "text-rose" },
            ].map((m) => (
              <div key={m.label} className="text-center lg:px-4">
                <p className={cn("text-4xl font-bold tracking-[-0.035em] sm:text-5xl", m.color)}>
                  <AnimatedCounter end={m.value} suffix={m.suffix} />
                </p>
                <p className="mt-2 text-xs font-semibold text-ink-secondary/80 sm:text-sm">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section
        id="use-cases"
        className="relative z-10 mx-auto max-w-[1280px] px-5 pb-20 sm:px-8 lg:pb-24"
      >
        <div className="max-w-xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Use cases
          </p>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
            Built for Indian finance teams{" "}
            <span className="font-display-italic font-normal text-accent">
              at every scale.
            </span>
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {USE_CASES.map((uc, i) => {
            const Icon = uc.icon;
            const st = USE_CASE_STYLES[i % USE_CASE_STYLES.length];
            return (
              <div
                key={uc.title}
                className={cn(
                  "rounded-card border bg-gradient-to-br p-6 card-bevel transition-all duration-200 hover:-translate-y-1.5 hover:shadow-lift",
                  st.bg
                )}
              >
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-[13px]",
                    st.icon
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{uc.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary/85">{uc.desc}</p>
                <ul className="mt-5 space-y-2 border-t border-hairline/80 pt-4 text-xs font-medium text-ink-secondary">
                  {uc.points.map((pt) => (
                    <li key={pt} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section
        id="faq"
        className="relative z-10 mx-auto max-w-[820px] px-5 pb-20 sm:px-8"
      >
        <div className="mb-10 space-y-2 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            FAQ
          </p>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink">
            Common questions
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={faq.q}
                className={cn(
                  "overflow-hidden rounded-[20px] border bg-surface transition-all",
                  open ? "border-accent-border shadow-card" : "border-hairline shadow-xs hover:border-hairline-strong"
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-ink"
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
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-hairline/70 px-6 py-4 text-sm leading-relaxed text-muted">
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

      {/* Final CTA Band */}
      <section className="relative z-10 mx-auto max-w-[1280px] px-5 pb-20 sm:px-8">
        <div className="relative overflow-hidden rounded-[30px] border border-violet-border bg-gradient-to-br from-accent-soft via-violet-soft/85 to-cyan-soft/85 px-6 py-16 text-center shadow-lift sm:px-12">
          <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-rose/18 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-12 h-52 w-52 rounded-full bg-cyan/22 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[44px] sm:leading-[1.1]">
              See your month-end run on{" "}
              <span className="font-display-italic font-normal text-gradient">
                autopilot.
              </span>
            </h2>
            <p className="mx-auto mt-3.5 max-w-xl text-sm text-muted sm:text-base">
              No signup, no credit card, no ERP setup. Click straight into the live
              dashboard and test every workflow with persistent demo state.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/dashboard">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Launch Live Demo
                </Button>
              </Link>
              <Button variant="secondary" size="lg" onClick={() => setContactOpen(true)}>
                Book a walkthrough
              </Button>
            </div>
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
                Interactive sales demo for the Finance & Accounting Solutions suite on
                sentientdigital.in/solutions. All data is simulated locally in your browser.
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
                        <span className="h-1.5 w-1.5 rounded-pill bg-accent" />
                        {s.name} (Active Demo)
                      </Link>
                    ) : (
                      <span className="text-subtle">{s.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                Quick Links
              </p>
              <ul className="mt-3 space-y-2 text-xs text-muted">
                <li><Link href="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link></li>
                <li><Link href="/payables" className="hover:text-ink transition-colors">Payables (AP)</Link></li>
                <li><Link href="/receivables" className="hover:text-ink transition-colors">Receivables (AR)</Link></li>
                <li><Link href="/reconciliation" className="hover:text-ink transition-colors">Reconciliation</Link></li>
                <li><Link href="/reports" className="hover:text-ink transition-colors">Reports & MIS</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-hairline pt-6 text-[11px] text-subtle sm:flex-row sm:items-center">
            <p>© 2026 Sentient Digital Pvt. Ltd. — Sales Demo Environment</p>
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
  );
}
