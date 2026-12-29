import React from "react";
import { cn } from "@/lib/cn";

export function BorderBeam({
  children,
  className,
  innerClassName,
  durationSec = 8,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  durationSec?: number;
}) {
  return (
    <div className={cn("border-beam-ring rounded-[28px] p-[1.5px]", className)}>
      <div
        aria-hidden="true"
        className="border-beam-glow"
        style={{ animationDuration: `${durationSec}s` }}
      />
      <div
        className={cn(
          "relative z-10 h-full w-full rounded-[26.5px] bg-surface",
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
