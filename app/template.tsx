"use client";

import React from "react";
import { motion } from "framer-motion";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Barba.js-style editorial hairline sweep on route navigation */}
      <div
        aria-hidden="true"
        className="route-sweep-bar pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-gradient-to-r from-accent via-teal to-amber-bright"
      />
      <motion.div
        initial={{ opacity: 0.92, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
