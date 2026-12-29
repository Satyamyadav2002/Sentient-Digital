"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/cn";

gsap.registerPlugin(ScrollTrigger);

interface ManifestoToken {
  text: string;
  accent?: boolean;
  italic?: boolean;
}

const TOKENS: ManifestoToken[] = [
  { text: "Finance" },
  { text: "teams" },
  { text: "shouldn’t" },
  { text: "spend" },
  { text: "the" },
  { text: "first" },
  { text: "ten" },
  { text: "days" },
  { text: "of" },
  { text: "every" },
  { text: "month" },
  { text: "chasing", italic: true, accent: true },
  { text: "PDFs,", italic: true, accent: true },
  { text: "WhatsApp", italic: true, accent: true },
  { text: "approvals,", italic: true, accent: true },
  { text: "and" },
  { text: "mystery" },
  { text: "bank" },
  { text: "lines." },
  { text: "Every" },
  { text: "bill," },
  { text: "match," },
  { text: "and" },
  { text: "ledger" },
  { text: "entry" },
  { text: "belongs" },
  { text: "in" },
  { text: "one" },
  { text: "calm,", italic: true, accent: true },
  { text: "auditable", italic: true, accent: true },
  { text: "rhythm.", italic: true, accent: true },
];

export function KineticManifesto() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const words = el.querySelectorAll<HTMLElement>("[data-manifesto-word]");
    if (reduced) {
      words.forEach((w) => {
        w.style.opacity = "1";
      });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: 0.34 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            end: "bottom 55%",
            scrub: 0.55,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="scroll-mt-24 relative z-10 border-y border-hairline bg-gradient-to-b from-surface via-canvas to-surface py-20 lg:py-28"
    >
      <div aria-hidden="true" className="ivory-dots pointer-events-none absolute inset-0 opacity-65" />
      <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            <span className="h-1.5 w-1.5 rounded-pill bg-amber-bright" />
            Editorial Manifesto · Sentient Digital
          </div>
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted tabular-nums">
            01 / Precision Over Noise
          </span>
        </div>

        <p className="text-[clamp(1.75rem,3.9vw,3.35rem)] font-semibold leading-[1.22] tracking-[-0.028em] text-ink">
          {TOKENS.map((tok, idx) => (
            <span
              key={`${tok.text}-${idx}`}
              data-manifesto-word
              className={cn(
                "mr-[0.26em] inline-block transition-colors duration-200",
                tok.italic && "font-display-italic font-normal",
                tok.accent && "text-gradient"
              )}
              style={{ opacity: 0.34 }}
            >
              {tok.text}
            </span>
          ))}
        </p>

        <div className="mt-12 grid grid-cols-1 gap-6 border-t border-hairline pt-7 text-xs text-muted sm:grid-cols-3">
          <div>
            <p className="font-semibold uppercase tracking-[0.14em] text-ink">
              Zero fabricated state
            </p>
            <p className="mt-1.5 leading-relaxed">
              Every invoice missing a PO or GRN stays transparently marked Unmatched — never disguised with invented IDs or scores.
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-[0.14em] text-ink">
              Single source of truth
            </p>
            <p className="mt-1.5 leading-relaxed">
              Landing figures, approval badges, KPIs, and reconciliation rings compute from the exact same live browser ledger.
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-[0.14em] text-ink">
              Editorial light craft
            </p>
            <p className="mt-1.5 leading-relaxed">
              Warm ivory surfaces, deep emerald authority, and burnished amber accents engineered for long month-end sessions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
