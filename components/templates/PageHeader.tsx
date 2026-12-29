import React from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  italicAccent?: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  italicAccent,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 rounded-pill border border-accent-border/60 bg-gradient-to-r from-accent-soft to-violet-soft px-2.5 py-0.5">
            <span className="h-1.5 w-1.5 rounded-pill bg-gradient-to-r from-accent to-rose" />
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-accent">
              {eyebrow}
            </p>
          </div>
        )}
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
          {title}
          {italicAccent && (
            <>
              {" "}
              <span className="font-display-italic font-normal text-gradient">
                {italicAccent}
              </span>
            </>
          )}
        </h1>
        {description && (
          <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}
