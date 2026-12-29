"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquareText, Send, X, ArrowUpRight, Trash2 } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  answerCopilotQuestion,
  COPILOT_SUGGESTIONS,
  CopilotReply,
} from "@/lib/copilot";
import { cn } from "@/lib/cn";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reply?: CopilotReply;
  streaming?: boolean;
}

function renderBoldText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, idx) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={idx} className="font-semibold text-ink">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{p}</React.Fragment>
    )
  );
}

export function FinanceCopilot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Namaste! Main aapka local **Finance Copilot** hoon — aapke live browser ledger se turant cash, overdue customers, due bills, GST/TDS aur forecast calculate karta hoon. Koi real API call nahi hoti.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const apInvoices = useFinanceStore((s) => s.apInvoices);
  const arInvoices = useFinanceStore((s) => s.arInvoices);
  const reconMatches = useFinanceStore((s) => s.reconMatches);
  const expenses = useFinanceStore((s) => s.expenses);
  const purchaseOrders = useFinanceStore((s) => s.purchaseOrders);
  const grns = useFinanceStore((s) => s.grns);
  const paymentRuns = useFinanceStore((s) => s.paymentRuns);
  const complianceFilings = useFinanceStore((s) => s.complianceFilings);
  const itcMismatches = useFinanceStore((s) => s.itcMismatches);
  const misSeries = useFinanceStore((s) => s.misSeries);
  const activities = useFinanceStore((s) => s.activities);
  const settings = useFinanceStore((s) => s.settings);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setInput("");

    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const reply = answerCopilotQuestion(trimmed, {
      apInvoices,
      arInvoices,
      reconMatches,
      expenses,
      purchaseOrders,
      grns,
      paymentRuns,
      complianceFilings,
      itcMismatches,
      misSeries,
      activities,
      settings,
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const asstId = `a-${Date.now() + 1}`;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: asstId, role: "assistant", content: reply.text, reply, streaming: false },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: asstId, role: "assistant", content: "", reply, streaming: true },
    ]);

    const words = reply.text.split(" ");
    let idx = 0;
    timerRef.current = window.setInterval(() => {
      idx += 2;
      const done = idx >= words.length;
      const slice = words.slice(0, idx).join(" ");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === asstId
            ? { ...m, content: done ? reply.text : slice, streaming: !done }
            : m
        )
      );
      if (done && timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }, 32);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Finance Copilot"
        className="no-print fixed bottom-5 right-5 z-40 inline-flex h-11 items-center gap-2 rounded-pill border border-forest/20 bg-accent px-4 text-sm font-semibold text-white shadow-lift transition-transform hover:scale-[1.02] hover:bg-accent-hover active:scale-[0.98]"
      >
        <MessageSquareText className="h-4 w-4" />
        <span>Ask AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <div
            className="no-print fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="AI Finance Copilot"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline-strong bg-surface shadow-modal"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between gap-3 border-b border-hairline bg-canvas px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink">
                    Finance Copilot
                  </h2>
                  <p className="text-[11px] text-muted">
                    Live answers from localStorage ledger · No external API
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Clear conversation"
                    title="Clear chat"
                    onClick={() =>
                      setMessages([
                        {
                          id: "welcome-reset",
                          role: "assistant",
                          content:
                            "Chat cleared. Koi bhi question poochhein — cash position, due payments, overdue AR, GST/TDS, ya 13-week forecast.",
                        },
                      ])
                    }
                    className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Close copilot"
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Suggested chips */}
              <div className="flex gap-1.5 overflow-x-auto border-b border-hairline bg-surface px-4 py-2.5">
                {COPILOT_SUGGESTIONS.slice(0, 4).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => ask(chip)}
                    className="shrink-0 rounded-pill border border-hairline-strong bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent whitespace-nowrap"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Message thread */}
              <div
                ref={scrollRef}
                className="flex-1 space-y-4 overflow-y-auto bg-canvas/55 p-4"
              >
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "flex flex-col gap-2",
                      m.role === "user" ? "items-end" : "items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[92%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed",
                        m.role === "user"
                          ? "bg-accent text-white"
                          : "border border-hairline bg-surface text-ink-secondary shadow-xs"
                      )}
                    >
                      <p>
                        {renderBoldText(m.content)}
                        {m.streaming && (
                          <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-accent align-middle" />
                        )}
                      </p>

                      {!m.streaming && m.reply?.rows && m.reply.rows.length > 0 && (
                        <div className="mt-3 divide-y divide-hairline overflow-hidden rounded-[10px] border border-hairline bg-canvas/70">
                          {m.reply.rows.map((r, i) =>
                            r.href ? (
                              <Link
                                key={i}
                                href={r.href}
                                onClick={() => setOpen(false)}
                                className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-accent-soft/60 transition-colors"
                              >
                                <span className="truncate text-ink-secondary">
                                  {r.label}
                                </span>
                                <span className="shrink-0 font-semibold text-ink tabular-nums">
                                  {r.value}
                                </span>
                              </Link>
                            ) : (
                              <button
                                key={i}
                                type="button"
                                onClick={() =>
                                  r.value === "Ask →" ? ask(r.label) : undefined
                                }
                                className={cn(
                                  "flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs",
                                  r.value === "Ask →" && "hover:bg-accent-soft/60"
                                )}
                              >
                                <span className="truncate text-ink-secondary">
                                  {r.label}
                                </span>
                                <span className="shrink-0 font-semibold text-accent tabular-nums">
                                  {r.value}
                                </span>
                              </button>
                            )
                          )}
                        </div>
                      )}

                      {!m.streaming && m.reply?.links && m.reply.links.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.reply.links.map((lk) => (
                            <Link
                              key={lk.label}
                              href={lk.href}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 rounded-pill border border-accent-border bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
                            >
                              {lk.label}
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Input form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(input);
                }}
                className="flex items-center gap-2 border-t border-hairline bg-surface p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask in English or Hinglish…"
                  className="h-10 flex-1 rounded-control border border-hairline-strong bg-canvas px-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
                />
                <button
                  type="submit"
                  aria-label="Send question"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-accent text-white hover:bg-accent-hover disabled:opacity-40"
                  disabled={!input.trim()}
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
