"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { useFinanceStore } from "@/lib/store";
import { computeDashboardMetrics, EXPENSE_CATEGORIES, getTodayIso } from "@/lib/finance";
import { formatINR } from "@/lib/format";
import { ExpenseCategory } from "@/lib/types";
import { cn } from "@/lib/cn";

const QUICK_CMDS = [
  "invoice banao Sharma Traders 50000",
  "expense add 2400 Travel Ananya",
  "receivables kitna hai",
  "cash kya hai",
];

export default function WhatsappAssistantPage() {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const messages = useFinanceStore((s) => s.whatsappMessages);
  const addWhatsappMessage = useFinanceStore((s) => s.addWhatsappMessage);
  const addArInvoice = useFinanceStore((s) => s.addArInvoice);
  const addExpenseClaim = useFinanceStore((s) => s.addExpenseClaim);
  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const settings = useFinanceStore((s) => s.settings);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setText("");
    addWhatsappMessage({ role: "user", text: cmd });

    const lower = cmd.toLowerCase();

    // Command 1: "invoice banao <Customer Name> <Amount>"
    const invMatch = cmd.match(/invoice\s+(?:banao|create|add)\s+(.+?)\s+(\d{3,9})/i);
    if (invMatch) {
      const customer = invMatch[1].trim();
      const taxable = Number(invMatch[2]);
      const created = addArInvoice({
        customer,
        customerEmail: "",
        customerPhone: "",
        gstin: "",
        description: "Created via WhatsApp finance command",
        taxableAmount: taxable,
        gstRate: 18,
        dueDate: "2027-01-25",
        status: "Draft",
      });
      addWhatsappMessage({
        role: "bot",
        text: `Done! Draft customer invoice ${created.invoiceNo} save ho gaya hai (AR/Aging/Output GST mein tab tak count nahi hoga jab tak aap Receivables se Issue na karein):\n• Customer: ${customer}\n• Taxable: ${formatINR(taxable)} (+18% GST = ${formatINR(created.totalAmount)})\n• Status: Draft`,
        linkHref: "/receivables",
        linkLabel: "Issue in Receivables →",
      });
      return;
    }

    // Command 2: "expense add <Amount> <Category> <Employee>"
    const expMatch = cmd.match(/expense\s+(?:add|banao|log)\s+(\d{2,8})\s+(\w+)(?:\s+(.+))?/i);
    if (expMatch) {
      const amount = Number(expMatch[1]);
      const rawCat = expMatch[2];
      const matchedCat =
        EXPENSE_CATEGORIES.find((c) => c.toLowerCase().startsWith(rawCat.toLowerCase())) ??
        "Office Supplies";
      const employee = (expMatch[3] || "Demo Employee").trim();
      const claim = addExpenseClaim({
        employee,
        role: "Team Member",
        department: "Operations",
        category: matchedCat as ExpenseCategory,
        description: "Logged via WhatsApp assistant",
        amount,
        receiptAttached: false,
        date: getTodayIso(),
      });
      addWhatsappMessage({
        role: "bot",
        text: `Expense claim log ho gaya!\n• Employee: ${claim.employee}\n• Category: ${claim.category} · ${formatINR(amount)}\n• Status: ${claim.status} (receipt pending)`,
        linkHref: "/expenses",
        linkLabel: "Open Expenses →",
      });
      return;
    }

    // Queries
    const metrics = computeDashboardMetrics({
      apInvoices,
      arInvoices,
      reconMatches,
      expenses,
      settings,
    });
    if (lower.includes("receiv") || lower.includes("overdue") || lower.includes("lena")) {
      const draftNote =
        metrics.draftArCount > 0
          ? `\n• Drafts excluded: ${metrics.draftArCount} draft invoice${metrics.draftArCount === 1 ? "" : "s"}`
          : "";
      addWhatsappMessage({
        role: "bot",
        text: `Total receivables (open issued): ${formatINR(metrics.totalReceivables)} across ${metrics.arCount} issued invoices.\n• Overdue: ${formatINR(metrics.overdueAr)} (${metrics.overdueArCount} accounts)${draftNote}`,
        linkHref: "/receivables",
        linkLabel: "View AR Aging →",
      });
      return;
    }
    if (lower.includes("cash") || lower.includes("balance") || lower.includes("paisa")) {
      addWhatsappMessage({
        role: "bot",
        text: `Live cash position: ${formatINR(metrics.cashPosition)}\n• AP due (7d): ${formatINR(metrics.payablesDueWeek)}\n• Bank match rate: ${metrics.matchRate}%`,
        linkHref: "/dashboard",
        linkLabel: "Open Dashboard →",
      });
      return;
    }

    addWhatsappMessage({
      role: "bot",
      text: "Samajh nahi aaya — yeh commands try karein:\n• \"invoice banao Sharma Traders 50000\"\n• \"expense add 2400 Travel Ananya\"\n• \"receivables kitna hai\"\n• \"cash kya hai\"",
    });
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="WhatsApp Finance Assistant"
        title="Hinglish chat &"
        italicAccent="instant entries."
        description="Simulated WhatsApp Business desk tied directly to your live store — Hinglish commands actually create AR invoices & expense claims (browser-local, zero real WhatsApp API)."
      />

      <div className="mx-auto max-w-2xl overflow-hidden rounded-card border border-hairline-strong bg-surface shadow-card">
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-hairline bg-accent px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
              SD
            </span>
            <div>
              <p className="text-sm font-semibold">Sentient Finance Bot</p>
              <p className="text-[11px] text-white/80">Simulated WhatsApp Business · Online</p>
            </div>
          </div>
          <span className="rounded-pill bg-white/15 px-2.5 py-0.5 text-[10px] font-medium">
            Demo Local
          </span>
        </div>

        {/* Quick commands */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-hairline bg-canvas px-4 py-2.5">
          {QUICK_CMDS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleSend(c)}
              className="shrink-0 rounded-pill border border-hairline-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-secondary hover:border-accent-border hover:text-accent whitespace-nowrap"
            >
              {c}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="h-[380px] space-y-3 overflow-y-auto bg-canvas/70 p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex",
                m.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[82%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs whitespace-pre-wrap",
                  m.role === "user"
                    ? "bg-accent-soft text-ink border border-accent-border"
                    : "bg-surface text-ink-secondary border border-hairline"
                )}
              >
                <p>{m.text}</p>
                {m.linkHref && m.linkLabel && (
                  <Link
                    href={m.linkHref}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                  >
                    {m.linkLabel}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(text);
          }}
          className="flex items-center gap-2 border-t border-hairline bg-surface p-3"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Try: invoice banao Sharma Traders 50000'
            className="h-10 flex-1 rounded-pill border border-hairline-strong bg-canvas px-4 text-sm text-ink placeholder:text-subtle focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send WhatsApp command"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white hover:bg-accent-hover disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </AppShell>
  );
}
