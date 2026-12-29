"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "@/components/organisms/Sidebar";
import { TopBar } from "@/components/organisms/TopBar";
import { ToastViewport } from "@/components/molecules/Toast";
import { FinanceCopilot } from "@/components/organisms/FinanceCopilot";
import { useFinanceStore } from "@/lib/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setHydrated = useFinanceStore((s) => s.setHydrated);

  useEffect(() => {
    setHydrated(true);
  }, [setHydrated]);

  return (
    <div className="relative min-h-screen bg-canvas app-atmosphere">
      <div
        aria-hidden="true"
        className="ivory-dots pointer-events-none fixed inset-0 opacity-45"
      />
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-[260px]">
        <TopBar onOpenMobile={() => setMobileOpen(true)} />
        <motion.main
          initial={{ opacity: 0.94, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-8"
        >
          {children}
        </motion.main>
      </div>
      <ToastViewport />
      <FinanceCopilot />
    </div>
  );
}
