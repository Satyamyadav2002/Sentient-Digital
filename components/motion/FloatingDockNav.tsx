"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

const CHAPTERS = [
  { id: "modules", label: "Modules" },
  { id: "comparison", label: "Compare" },
  { id: "roi", label: "ROI" },
  { id: "manifesto", label: "Manifesto" },
  { id: "roles", label: "Teams" },
  { id: "faq", label: "FAQ" },
];

export function FloatingDockNav() {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState("manifesto");

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 520);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
    );

    CHAPTERS.forEach((ch) => {
      const node = document.getElementById(ch.id);
      if (node) observer.observe(node);
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          aria-label="Section quick navigation"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-pill border border-hairline-strong/90 bg-surface/88 p-1.5 shadow-modal backdrop-blur-xl md:flex"
        >
          {CHAPTERS.map((ch) => {
            const isActive = active === ch.id;
            return (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                className={cn(
                  "relative rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors",
                  isActive ? "text-white" : "text-ink-secondary hover:text-ink"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="dock-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-pill bg-gradient-to-r from-accent to-forest shadow-xs"
                  />
                )}
                <span className="relative z-10">{ch.label}</span>
              </a>
            );
          })}
          <span className="mx-1 h-4 w-px bg-hairline" />
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-pill bg-amber-soft px-3.5 py-1.5 text-xs font-semibold text-amber transition-colors hover:bg-amber-border/50"
          >
            Live Demo
            <ArrowRight className="h-3 w-3" />
          </Link>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
